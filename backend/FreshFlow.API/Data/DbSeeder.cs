using FreshFlow.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Data;

/// <summary>
/// Seeds the database with initial roles, an admin user, and reference data
/// (PricingTiers, StorageLocations, sample Suppliers/Products).
/// Idempotent — safe to run on every startup.
/// </summary>
public static class DbSeeder
{
    private static readonly string[] Roles =
    [
        "WarehouseManager",
        "SalesAgent",
        "ProcurementOfficer",
        "RestaurantClient",
        "SystemAdministrator"
    ];

    public static async Task SeedAsync(IServiceProvider services)
    {
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();
        var db = services.GetRequiredService<FreshFlowDbContext>();

        // ── Apply pending migrations ──────────────────────────────────────────
        await db.Database.MigrateAsync();

        // ── Roles ─────────────────────────────────────────────────────────────
        foreach (var role in Roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        // ── System Administrator ──────────────────────────────────────────────
        const string adminEmail = "admin@freshflow.io";
        if (await userManager.FindByEmailAsync(adminEmail) is null)
        {
            var admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FirstName = "System",
                LastName = "Administrator",
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(admin, "Admin@1234!");
            if (result.Succeeded)
                await userManager.AddToRoleAsync(admin, "SystemAdministrator");
        }

        // ── Pricing Tiers ─────────────────────────────────────────────────────
        if (!await db.PricingTiers.AnyAsync())
        {
            db.PricingTiers.AddRange(
                new PricingTier { TierName = "Bronze",   MinVolumeThreshold = 0,        DiscountPercentage = 0.00m, SortOrder = 1 },
                new PricingTier { TierName = "Silver",   MinVolumeThreshold = 50000,    DiscountPercentage = 0.05m, SortOrder = 2 },
                new PricingTier { TierName = "Gold",     MinVolumeThreshold = 150000,   DiscountPercentage = 0.10m, SortOrder = 3 },
                new PricingTier { TierName = "Platinum", MinVolumeThreshold = 500000,   DiscountPercentage = 0.15m, SortOrder = 4 }
            );
            await db.SaveChangesAsync();
        }

        // ── Storage Locations ─────────────────────────────────────────────────
        if (!await db.StorageLocations.AnyAsync())
        {
            db.StorageLocations.AddRange(
                new StorageLocation { Name = "Cold Room A",  LocationCode = "CR-A", TargetTempMin = 0,   TargetTempMax = 4  },
                new StorageLocation { Name = "Cold Room B",  LocationCode = "CR-B", TargetTempMin = 0,   TargetTempMax = 4  },
                new StorageLocation { Name = "Freezer 1",   LocationCode = "FZ-1", TargetTempMin = -18, TargetTempMax = -15},
                new StorageLocation { Name = "Dry Store",   LocationCode = "DS-1", TargetTempMin = 15,  TargetTempMax = 25 }
            );
            await db.SaveChangesAsync();
        }

        // ── Demo Suppliers ────────────────────────────────────────────────────
        if (!await db.Suppliers.AnyAsync())
        {
            db.Suppliers.AddRange(
                new Supplier { Name = "AgroFresh Farms",   ContactName = "Rahim Uddin",  ContactEmail = "rahim@agrofresh.bd",  ContactPhone = "01711-000001" },
                new Supplier { Name = "DairyPure Co.",     ContactName = "Salma Khatun", ContactEmail = "salma@dairypure.bd",  ContactPhone = "01711-000002" },
                new Supplier { Name = "SeaHarvest Ltd.",   ContactName = "Kamal Hossain",ContactEmail = "kamal@seaharvest.bd", ContactPhone = "01711-000003" }
            );
            await db.SaveChangesAsync();
        }

        // ── Demo Products ─────────────────────────────────────────────────────
        if (!await db.Products.AnyAsync())
        {
            db.Products.AddRange(
                new Product { Name = "Fresh Hilsa Fish",  Category = "Seafood",     Unit = "kg",     BaselinePrice = 1200m,  Description = "Premium Hilsa from Padma River"  },
                new Product { Name = "Full Cream Milk",   Category = "Dairy",       Unit = "litre",  BaselinePrice = 75m,    Description = "Pasteurised full-cream cow's milk" },
                new Product { Name = "Baby Spinach",      Category = "Vegetables",  Unit = "kg",     BaselinePrice = 180m,   Description = "Hydroponic baby spinach leaves"   },
                new Product { Name = "Chicken Breast",    Category = "Poultry",     Unit = "kg",     BaselinePrice = 420m,   Description = "Boneless skinless chicken breast" },
                new Product { Name = "Roma Tomatoes",     Category = "Vegetables",  Unit = "kg",     BaselinePrice = 95m,    Description = "Vine-ripened roma tomatoes"       },
                new Product { Name = "Greek Yoghurt",     Category = "Dairy",       Unit = "kg",     BaselinePrice = 350m,   Description = "Plain full-fat Greek yoghurt"     }
            );
            await db.SaveChangesAsync();
        }
    }
}
