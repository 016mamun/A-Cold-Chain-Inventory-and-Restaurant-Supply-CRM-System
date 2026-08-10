using FreshFlow.API.Data;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Services;

// ─── DTOs ──────────────────────────────────────────────────────────────────────

public record VendorSpoilageDto(
    Guid SupplierId,
    string SupplierName,
    decimal TotalSupplied,
    decimal TotalSpoiled,
    decimal SpoilageRatePercent
);

public record MonthlyDemandDto(
    string YearMonth,      // "2024-07"
    string ProductCategory,
    decimal TotalVolume
);

public record AnalyticsSummaryDto(
    IEnumerable<VendorSpoilageDto> VendorSpoilage,
    IEnumerable<MonthlyDemandDto> MonthlyDemand,
    decimal OverallSpoilageRatePercent
);

// ─── Interface / Implementation ────────────────────────────────────────────────

public interface IAnalyticsService
{
    Task<IEnumerable<VendorSpoilageDto>> GetVendorSpoilageAsync(DateTime from, DateTime to);
    Task<IEnumerable<MonthlyDemandDto>> GetMonthlyDemandAsync(int rollingMonths);
    Task<AnalyticsSummaryDto> GetDashboardSummaryAsync();
}

public class AnalyticsService : IAnalyticsService
{
    private readonly FreshFlowDbContext _db;

    public AnalyticsService(FreshFlowDbContext db) => _db = db;

    public async Task<IEnumerable<VendorSpoilageDto>> GetVendorSpoilageAsync(DateTime from, DateTime to)
    {
        // Total supplied per supplier in window = sum of QuantityOnHand + all allocations + all wastage
        var supplied = await _db.Batches
            .Where(b => b.HarvestOrPackDate >= from && b.HarvestOrPackDate <= to)
            .GroupBy(b => new { b.SupplierId, b.Supplier.Name })
            .Select(g => new
            {
                g.Key.SupplierId,
                SupplierName = g.Key.Name,
                TotalSupplied = g.Sum(b =>
                    b.QuantityOnHand
                    + b.BatchAllocations.Sum(a => a.QuantityAllocated)
                    + b.WastageLogs.Sum(w => w.QuantityLost))
            })
            .ToListAsync();

        var spoiled = await _db.WastageLogs
            .Where(w => w.Timestamp >= from && w.Timestamp <= to)
            .GroupBy(w => w.Batch.SupplierId)
            .Select(g => new { SupplierId = g.Key, TotalSpoiled = g.Sum(w => w.QuantityLost) })
            .ToListAsync();

        var spoiledDict = spoiled.ToDictionary(s => s.SupplierId, s => s.TotalSpoiled);

        return supplied.Select(s =>
        {
            spoiledDict.TryGetValue(s.SupplierId, out var totalSpoiled);
            var rate = s.TotalSupplied > 0 ? (totalSpoiled / s.TotalSupplied) * 100 : 0;
            return new VendorSpoilageDto(s.SupplierId, s.SupplierName, s.TotalSupplied, totalSpoiled, Math.Round(rate, 2));
        });
    }

    public async Task<IEnumerable<MonthlyDemandDto>> GetMonthlyDemandAsync(int rollingMonths = 12)
    {
        var from = DateTime.UtcNow.AddMonths(-rollingMonths);

        var rows = await _db.OrderLines
            .Where(ol => ol.Order.CreatedAt >= from && ol.Order.Status != Models.OrderStatus.Cancelled)
            .GroupBy(ol => new
            {
                Year = ol.Order.CreatedAt.Year,
                Month = ol.Order.CreatedAt.Month,
                ol.Product.Category
            })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                g.Key.Category,
                TotalVolume = g.Sum(ol => ol.QuantityOrdered)
            })
            .OrderBy(r => r.Year).ThenBy(r => r.Month)
            .ToListAsync();

        return rows.Select(r => new MonthlyDemandDto(
            $"{r.Year}-{r.Month:D2}",
            r.Category,
            r.TotalVolume));
    }

    public async Task<AnalyticsSummaryDto> GetDashboardSummaryAsync()
    {
        var to = DateTime.UtcNow;
        var from = to.AddMonths(-3);

        var vendorSpoilage = (await GetVendorSpoilageAsync(from, to)).ToList();
        var monthlyDemand = (await GetMonthlyDemandAsync(6)).ToList();

        var totalSupplied = vendorSpoilage.Sum(v => v.TotalSupplied);
        var totalSpoiled = vendorSpoilage.Sum(v => v.TotalSpoiled);
        var overall = totalSupplied > 0 ? Math.Round((totalSpoiled / totalSupplied) * 100, 2) : 0;

        return new AnalyticsSummaryDto(vendorSpoilage, monthlyDemand, overall);
    }
}
