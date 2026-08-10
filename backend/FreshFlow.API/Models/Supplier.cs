namespace FreshFlow.API.Models;

/// <summary>
/// A food/ingredient supplier (farm, processor, or wholesaler).
/// </summary>
public class Supplier
{
    public Guid SupplierId { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string ContactName { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Country { get; set; } = "Bangladesh";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Batch> Batches { get; set; } = new List<Batch>();
}
