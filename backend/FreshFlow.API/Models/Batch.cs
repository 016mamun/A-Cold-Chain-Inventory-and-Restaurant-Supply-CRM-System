namespace FreshFlow.API.Models;

public enum BatchStatus
{
    Active,
    FlashSale,
    Closed,
    Spoiled
}

/// <summary>
/// A physical batch of a product received from a supplier.
/// FEFO allocation: batches are consumed in ExpiryDate ASC order.
/// Concurrency token (RowVersion) prevents double-allocation under concurrent requests.
/// </summary>
public class Batch
{
    public Guid BatchId { get; set; } = Guid.NewGuid();

    /// <summary>Human-readable batch number, e.g. "BATCH-20240712-001"</summary>
    public string BatchNumber { get; set; } = string.Empty;

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public Guid SupplierId { get; set; }
    public Supplier Supplier { get; set; } = null!;

    public DateTime HarvestOrPackDate { get; set; }

    /// <summary>Minimum required storage temperature in °C.</summary>
    public decimal StorageTempMin { get; set; }

    /// <summary>Maximum allowed storage temperature in °C.</summary>
    public decimal StorageTempMax { get; set; }

    /// <summary>
    /// Calculated: HarvestOrPackDate + ShelfLifeDays.
    /// FEFO sorts by this field ascending.
    /// </summary>
    public DateTime ExpiryDate { get; set; }

    /// <summary>Number of days from harvest/pack date until expiry.</summary>
    public int ShelfLifeDays { get; set; }

    /// <summary>
    /// Decremented atomically during order allocation.
    /// Protected by RowVersion concurrency token.
    /// </summary>
    public decimal QuantityOnHand { get; set; }

    public BatchStatus Status { get; set; } = BatchStatus.Active;

    /// <summary>
    /// Flash-sale effective price override. Set by MarkdownEvaluationJob.
    /// Null when Status != FlashSale.
    /// </summary>
    public decimal? FlashSalePrice { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// EF Core optimistic concurrency token (PostgreSQL uses xmin column or a byte[]).
    /// Prevents two concurrent transactions from reading the same QuantityOnHand value
    /// and both decrementing it, causing double-allocation.
    /// </summary>
    public byte[] RowVersion { get; set; } = Guid.NewGuid().ToByteArray();

    // Navigation
    public ICollection<TemperatureLog> TemperatureLogs { get; set; } = new List<TemperatureLog>();
    public ICollection<BatchAllocation> BatchAllocations { get; set; } = new List<BatchAllocation>();
    public ICollection<WastageLog> WastageLogs { get; set; } = new List<WastageLog>();
}
