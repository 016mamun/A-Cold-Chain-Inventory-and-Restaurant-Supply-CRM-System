namespace FreshFlow.API.Models;

public enum WastageReasonCode
{
    Spoilage,
    TemperatureBreak,
    PackagingDamage,
    QualityRejection,
    Expired,
    Other
}

/// <summary>
/// Records stock written off due to spoilage, damage, or quality failure.
/// Created by warehouse staff via the wastage-logging form.
/// Triggers a QuantityOnHand decrement on the Batch and may trigger Batch.Status = Spoiled.
/// </summary>
public class WastageLog
{
    public Guid WastageLogId { get; set; } = Guid.NewGuid();

    public Guid BatchId { get; set; }
    public Batch Batch { get; set; } = null!;

    public decimal QuantityLost { get; set; }

    /// <summary>Estimated cost of lost stock (QuantityLost × Batch.Product.BaselinePrice).</summary>
    public decimal EstimatedCostBasisValue { get; set; }

    public string ResponsibleStaffId { get; set; } = string.Empty;
    public ApplicationUser ResponsibleStaff { get; set; } = null!;

    public WastageReasonCode ReasonCode { get; set; }
    public string? Notes { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
