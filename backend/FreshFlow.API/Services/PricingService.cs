using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Services;

public interface IPricingService
{
    /// <summary>
    /// Resolves the effective unit price for a product for a given organization.
    /// If the batch is in FlashSale status, the flash-sale price takes priority.
    /// Otherwise, applies the organization's tier discount to the baseline price.
    /// </summary>
    Task<(decimal BaselinePrice, decimal EffectivePrice, decimal DiscountPercent, bool IsFlashSale)>
        GetEffectivePriceAsync(Guid productId, Guid organizationId, Guid? batchId = null);
}

public class PricingService : IPricingService
{
    private readonly FreshFlowDbContext _db;

    public PricingService(FreshFlowDbContext db) => _db = db;

    public async Task<(decimal BaselinePrice, decimal EffectivePrice, decimal DiscountPercent, bool IsFlashSale)>
        GetEffectivePriceAsync(Guid productId, Guid organizationId, Guid? batchId = null)
    {
        var product = await _db.Products.FindAsync(productId)
            ?? throw new KeyNotFoundException($"Product {productId} not found.");

        var baseline = product.BaselinePrice;

        // Check for FlashSale batch first
        if (batchId.HasValue)
        {
            var batch = await _db.Batches.FindAsync(batchId.Value);
            if (batch?.Status == BatchStatus.FlashSale && batch.FlashSalePrice.HasValue)
                return (baseline, batch.FlashSalePrice.Value, 0, true);
        }

        // Look up organization tier discount
        var org = await _db.Organizations
            .Include(o => o.CurrentTier)
            .FirstOrDefaultAsync(o => o.OrganizationId == organizationId);

        var discountPct = org?.CurrentTier?.DiscountPercentage ?? 0m;
        var effective = baseline * (1 - discountPct);

        return (baseline, Math.Round(effective, 2), discountPct, false);
    }
}
