namespace FreshFlow.API.Models;

public enum OrderStatus
{
    Pending,
    Confirmed,
    Dispatched,
    Delivered,
    Cancelled
}

public enum OrderType
{
    B2B,   // Via the restaurant portal
    POS    // Point-of-sale direct order
}

/// <summary>
/// A customer order from an Organization (B2B) or a POS transaction.
/// OrderLines reference specific Products; BatchAllocations link to physical Batches.
/// </summary>
public class Order
{
    public Guid OrderId { get; set; } = Guid.NewGuid();
    public string OrderNumber { get; set; } = string.Empty; // Human-readable, e.g. "ORD-20240712-001"

    public Guid OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;

    public string PlacedByUserId { get; set; } = string.Empty;
    public ApplicationUser PlacedByUser { get; set; } = null!;

    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public OrderType OrderType { get; set; } = OrderType.B2B;

    /// <summary>Total order value in BDT (sum of OrderLine totals, post-discount).</summary>
    public decimal TotalAmount { get; set; }

    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ConfirmedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }

    // Navigation
    public ICollection<OrderLine> OrderLines { get; set; } = new List<OrderLine>();
}
