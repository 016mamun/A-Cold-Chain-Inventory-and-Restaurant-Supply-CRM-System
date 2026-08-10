namespace FreshFlow.API.Models;

/// <summary>
/// Links an OrderLine to a specific Batch (physical stock).
/// One OrderLine may span multiple BatchAllocations when FEFO splits across batches.
/// </summary>
public class BatchAllocation
{
    public Guid BatchAllocationId { get; set; } = Guid.NewGuid();

    public Guid OrderLineId { get; set; }
    public OrderLine OrderLine { get; set; } = null!;

    public Guid BatchId { get; set; }
    public Batch Batch { get; set; } = null!;

    /// <summary>Quantity allocated from this specific batch.</summary>
    public decimal QuantityAllocated { get; set; }

    public DateTime AllocatedAt { get; set; } = DateTime.UtcNow;
}
