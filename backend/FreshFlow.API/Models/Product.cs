namespace FreshFlow.API.Models;

/// <summary>
/// A food/ingredient product in the catalog. Holds the canonical baseline price.
/// Discounted prices are computed on-the-fly from PricingTier — never stored here.
/// </summary>
public class Product
{
    public Guid ProductId { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty; // e.g. "Dairy", "Vegetables", "Meat"
    public string Unit { get; set; } = string.Empty;     // e.g. "kg", "litre", "piece"

    /// <summary>Canonical baseline price in BDT. Never discounted in-place.</summary>
    public decimal BaselinePrice { get; set; }

    public string? ImageUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Batch> Batches { get; set; } = new List<Batch>();
    public ICollection<OrderLine> OrderLines { get; set; } = new List<OrderLine>();
}
