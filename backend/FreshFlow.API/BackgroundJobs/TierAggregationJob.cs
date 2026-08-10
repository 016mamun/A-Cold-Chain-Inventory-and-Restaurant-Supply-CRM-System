using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.BackgroundJobs;

/// <summary>
/// Runs daily. Recomputes each Organization's rolling 3-month purchase volume
/// from confirmed Orders and reassigns CurrentTier based on PricingTier thresholds.
/// Tier changes take effect immediately on the next API request — no caching.
/// </summary>
public class TierAggregationJob : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<TierAggregationJob> _logger;

    public TierAggregationJob(IServiceScopeFactory scopeFactory, ILogger<TierAggregationJob> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("TierAggregationJob started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            var now = DateTime.UtcNow;
            // Runs 5 minutes after midnight UTC (after MarkdownJob)
            var nextRun = now.Date.AddDays(1).AddMinutes(5);
            var delay = nextRun - now;

            try { await Task.Delay(delay, stoppingToken); }
            catch (OperationCanceledException) { break; }

            await RunJobAsync(stoppingToken);
        }
    }

    private async Task RunJobAsync(CancellationToken ct)
    {
        _logger.LogInformation("TierAggregationJob: running at {Now:u}.", DateTime.UtcNow);

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FreshFlowDbContext>();

        var threeMonthsAgo = DateTime.UtcNow.AddMonths(-3);

        // All tiers ordered by threshold descending so we match the highest qualifying tier
        var tiers = await db.PricingTiers
            .OrderByDescending(t => t.MinVolumeThreshold)
            .ToListAsync(ct);

        var orgs = await db.Organizations
            .Include(o => o.CurrentTier)
            .ToListAsync(ct);

        foreach (var org in orgs)
        {
            var volume = await db.Orders
                .Where(o => o.OrganizationId == org.OrganizationId
                         && o.CreatedAt >= threeMonthsAgo
                         && o.Status != OrderStatus.Cancelled)
                .SumAsync(o => o.TotalAmount, ct);

            org.RollingPurchaseVolume = volume;

            // Find the highest tier the org qualifies for
            var newTier = tiers.FirstOrDefault(t => volume >= t.MinVolumeThreshold);
            var newTierId = newTier?.PricingTierId;

            if (org.CurrentTierId != newTierId)
            {
                _logger.LogInformation(
                    "Org {OrgName}: tier changed from {OldTier} → {NewTier} (volume={Volume:C}).",
                    org.Name, org.CurrentTier?.TierName ?? "None", newTier?.TierName ?? "None", volume);
                org.CurrentTierId = newTierId;
            }
        }

        await db.SaveChangesAsync(ct);
        _logger.LogInformation("TierAggregationJob: processed {Count} organizations.", orgs.Count);
    }
}
