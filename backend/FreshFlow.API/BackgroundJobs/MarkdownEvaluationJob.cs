using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.BackgroundJobs;

/// <summary>
/// Runs daily at midnight (UTC). Scans active batches and flags any batch with
/// ≤ DaysBeforeExpiryThreshold days remaining as FlashSale, applying a configurable
/// discount (FlashSaleDiscountMin–FlashSaleDiscountMax off baseline).
///
/// Uses a scoped DbContext factory so the long-running service doesn't keep a
/// single DbContext alive across multiple job runs.
/// </summary>
public class MarkdownEvaluationJob : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<MarkdownEvaluationJob> _logger;
    private readonly IConfiguration _config;

    public MarkdownEvaluationJob(
        IServiceScopeFactory scopeFactory,
        ILogger<MarkdownEvaluationJob> logger,
        IConfiguration config)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _config = config;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("MarkdownEvaluationJob started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            // Calculate delay until next midnight UTC
            var now = DateTime.UtcNow;
            var nextMidnight = now.Date.AddDays(1);
            var delay = nextMidnight - now;

            _logger.LogInformation("MarkdownEvaluationJob sleeping until {NextRun:u} (in {Delay:hh\\:mm\\:ss}).", nextMidnight, delay);

            try
            {
                await Task.Delay(delay, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }

            await RunJobAsync(stoppingToken);
        }

        _logger.LogInformation("MarkdownEvaluationJob stopped.");
    }

    private async Task RunJobAsync(CancellationToken ct)
    {
        _logger.LogInformation("MarkdownEvaluationJob: running evaluation at {Now:u}.", DateTime.UtcNow);

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FreshFlowDbContext>();

        var threshold = _config.GetValue<int>("Markdown:DaysBeforeExpiryThreshold", 2);
        var discountMin = _config.GetValue<decimal>("Markdown:FlashSaleDiscountMin", 0.30m);
        var discountMax = _config.GetValue<decimal>("Markdown:FlashSaleDiscountMax", 0.50m);
        // Use midpoint of the configurable discount band
        var discount = (discountMin + discountMax) / 2;

        var cutoff = DateTime.UtcNow.AddDays(threshold);

        var batches = await db.Batches
            .Include(b => b.Product)
            .Where(b => b.Status == BatchStatus.Active
                     && b.QuantityOnHand > 0
                     && b.ExpiryDate <= cutoff)
            .ToListAsync(ct);

        int updated = 0;
        foreach (var batch in batches)
        {
            batch.Status = BatchStatus.FlashSale;
            batch.FlashSalePrice = Math.Round(batch.Product.BaselinePrice * (1 - discount), 2);
            updated++;

            _logger.LogInformation(
                "Batch {BatchNumber} flagged FlashSale. ExpiryDate={Expiry:d}, FlashSalePrice={Price}.",
                batch.BatchNumber, batch.ExpiryDate, batch.FlashSalePrice);
        }

        if (updated > 0)
            await db.SaveChangesAsync(ct);

        _logger.LogInformation("MarkdownEvaluationJob: {Updated} batches updated.", updated);
    }
}
