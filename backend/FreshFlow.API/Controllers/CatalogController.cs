using FreshFlow.API.Data;
using FreshFlow.API.Models;
using FreshFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace FreshFlow.API.Controllers;

/// <summary>
/// Returns the product catalog with live pricing applied per the caller's organization tier.
/// Pricing is never cached — each request recalculates from the current tier.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CatalogController : ControllerBase
{
    private readonly FreshFlowDbContext _db;
    private readonly IPricingService _pricing;

    public CatalogController(FreshFlowDbContext db, IPricingService pricing)
    {
        _db = db;
        _pricing = pricing;
    }

    // GET /api/catalog
    [HttpGet]
    public async Task<IActionResult> GetCatalog(
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] bool includeFlashSale = true)
    {
        var orgIdClaim = User.FindFirstValue("organizationId");
        Guid orgId = Guid.Empty;
        if (!string.IsNullOrEmpty(orgIdClaim))
        {
            Guid.TryParse(orgIdClaim, out orgId);
        }

        var products = await _db.Products
            .Where(p => p.IsActive)
            .Where(p => category == null || p.Category == category)
            .Where(p => search == null || p.Name.Contains(search) || p.Description.Contains(search))
            .ToListAsync();

        // Fetch the best (soonest-expiry) active batch per product for flash-sale check
        var productIds = products.Select(p => p.ProductId).ToList();
        var batches = await _db.Batches
            .Where(b => productIds.Contains(b.ProductId)
                     && b.QuantityOnHand > 0
                     && (b.Status == BatchStatus.Active || b.Status == BatchStatus.FlashSale))
            .GroupBy(b => b.ProductId)
            .Select(g => g.OrderBy(b => b.ExpiryDate).First())
            .ToListAsync();

        var batchDict = batches.ToDictionary(b => b.ProductId);

        var items = new List<CatalogItemDto>();
        foreach (var product in products)
        {
            batchDict.TryGetValue(product.ProductId, out var batch);

            var (baseline, effective, discountPct, isFlashSale) = await _pricing
                .GetEffectivePriceAsync(product.ProductId, orgId, batch?.BatchId);

            if (!includeFlashSale && isFlashSale) continue;

            items.Add(new CatalogItemDto(
                product.ProductId,
                product.Name,
                product.Description,
                product.Category,
                product.Unit,
                baseline,
                effective,
                discountPct * 100, // as percentage
                isFlashSale,
                batch?.BatchId,
                batch?.QuantityOnHand ?? 0,
                batch?.ExpiryDate,
                batch is null ? 0 : (int)(batch.ExpiryDate - DateTime.UtcNow).TotalDays
            ));
        }

        return Ok(new { organizationId = orgId, count = items.Count, items });
    }

    // GET /api/catalog/categories
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _db.Products
            .Where(p => p.IsActive)
            .Select(p => p.Category)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();

        return Ok(categories);
    }
}

public record CatalogItemDto(
    Guid ProductId,
    string Name,
    string Description,
    string Category,
    string Unit,
    decimal BaselinePrice,
    decimal EffectivePrice,
    decimal DiscountPercent,
    bool IsFlashSale,
    Guid? BatchId,
    decimal QuantityAvailable,
    DateTime? ExpiryDate,
    int DaysUntilExpiry);
