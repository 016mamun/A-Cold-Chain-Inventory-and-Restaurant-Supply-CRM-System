namespace FreshFlow.API.Models;

/// <summary>
/// Cold-room temperature reading for a batch at a specific storage location.
/// Logged periodically by warehouse staff.
/// </summary>
public class TemperatureLog
{
    public Guid LogId { get; set; } = Guid.NewGuid();

    public Guid BatchId { get; set; }
    public Batch Batch { get; set; } = null!;

    public Guid StorageLocationId { get; set; }
    public StorageLocation StorageLocation { get; set; } = null!;

    /// <summary>Temperature in °C at time of reading.</summary>
    public decimal Temperature { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    public string? Notes { get; set; }
}
