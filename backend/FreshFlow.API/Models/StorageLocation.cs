namespace FreshFlow.API.Models;

/// <summary>
/// A physical cold storage room or zone in the warehouse.
/// </summary>
public class StorageLocation
{
    public Guid StorageLocationId { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;         // e.g. "Cold Room A", "Freezer 2"
    public string LocationCode { get; set; } = string.Empty; // e.g. "CR-A", "FZ-2"

    /// <summary>Target storage temperature range in °C.</summary>
    public decimal TargetTempMin { get; set; }
    public decimal TargetTempMax { get; set; }

    public bool IsActive { get; set; } = true;

    // Navigation
    public ICollection<TemperatureLog> TemperatureLogs { get; set; } = new List<TemperatureLog>();
}
