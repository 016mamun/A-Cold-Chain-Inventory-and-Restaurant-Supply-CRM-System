namespace FreshFlow.API.Models;

/// <summary>
/// A single product line within an Order.
/// The FEFO BatchAllocation records created by OrderService link this
/// line to the physical batch(es) consumed.
/// </summary>
public class OrderLine
{
    public Guid OrderLineId { get; set; } = Guid.NewGuid();

    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public decimal QuantityOrdered { get; set; }

    /// <summary>Unit price at time of order (after tier discount applied).</summary>
    public decimal UnitPrice { get; set; }

    /// <summary>Line total = QuantityOrdered * UnitPrice.</summary>
    public decimal LineTotal => QuantityOrdered * UnitPrice;

    // Navigation
    public ICollection<BatchAllocation> BatchAllocations { get; set; } = new List<BatchAllocation>();
}
