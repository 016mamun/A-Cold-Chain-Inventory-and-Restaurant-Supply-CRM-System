namespace FreshFlow.API.Models;

/// <summary>
/// Reference table for B2B customer loyalty tiers and their discount thresholds.
/// Thresholds and discounts are configurable — never hard-coded in app logic.
/// </summary>
public class PricingTier
{
    public Guid PricingTierId { get; set; } = Guid.NewGuid();

    /// <summary>Bronze, Silver, Gold, Platinum</summary>
    public string TierName { get; set; } = string.Empty;

    /// <summary>Minimum rolling 3-month purchase volume (BDT) for this tier.</summary>
    public decimal MinVolumeThreshold { get; set; }

    /// <summary>Discount percentage expressed as a decimal (e.g. 0.05 = 5%).</summary>
    public decimal DiscountPercentage { get; set; }

    public int SortOrder { get; set; }

    // Navigation
    public ICollection<Organization> Organizations { get; set; } = new List<Organization>();
}
