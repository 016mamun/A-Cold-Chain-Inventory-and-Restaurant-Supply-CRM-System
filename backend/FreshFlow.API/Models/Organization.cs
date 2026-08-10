namespace FreshFlow.API.Models;

/// <summary>
/// A restaurant, hotel, or catering company that buys from the distributor.
/// Linked to one or more ApplicationUser accounts (RestaurantClient role).
/// </summary>
public class Organization
{
    public Guid OrganizationId { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;

    /// <summary>
    /// Aggregated purchase volume for the rolling 3-month window.
    /// Recomputed nightly by TierAggregationJob.
    /// </summary>
    public decimal RollingPurchaseVolume { get; set; } = 0;

    public Guid? CurrentTierId { get; set; }
    public PricingTier? CurrentTier { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;

    // Navigation
    public ICollection<ApplicationUser> Users { get; set; } = new List<ApplicationUser>();
    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
