using Microsoft.AspNetCore.Identity;

namespace FreshFlow.API.Models;

/// <summary>
/// Extends IdentityUser with FreshFlow-specific profile fields.
/// </summary>
public class ApplicationUser : IdentityUser
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;

    /// <summary>
    /// Null for staff users (WarehouseManager, SalesAgent, etc.).
    /// Set for RestaurantClient users.
    /// </summary>
    public Guid? OrganizationId { get; set; }
    public Organization? Organization { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}
