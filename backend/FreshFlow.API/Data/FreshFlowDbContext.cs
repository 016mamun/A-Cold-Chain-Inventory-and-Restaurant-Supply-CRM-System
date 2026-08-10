using FreshFlow.API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Data;

/// <summary>
/// Single shared EF Core DbContext for all FreshFlow modules.
/// Inherits from IdentityDbContext to include ASP.NET Core Identity tables.
/// </summary>
public class FreshFlowDbContext : IdentityDbContext<ApplicationUser>
{
    public FreshFlowDbContext(DbContextOptions<FreshFlowDbContext> options) : base(options) { }

    // ─── Module A ────────────────────────────────────────────────────────────
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Batch> Batches => Set<Batch>();
    public DbSet<TemperatureLog> TemperatureLogs => Set<TemperatureLog>();
    public DbSet<StorageLocation> StorageLocations => Set<StorageLocation>();
    public DbSet<BatchAllocation> BatchAllocations => Set<BatchAllocation>();

    // ─── Module B ────────────────────────────────────────────────────────────
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<PricingTier> PricingTiers => Set<PricingTier>();

    // ─── Orders (shared across modules) ──────────────────────────────────────
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();

    // ─── Module C ────────────────────────────────────────────────────────────
    public DbSet<WastageLog> WastageLogs => Set<WastageLog>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder); // Must call base for Identity tables

        // ── Supplier ─────────────────────────────────────────────────────────
        builder.Entity<Supplier>(e =>
        {
            e.HasKey(s => s.SupplierId);
            e.Property(s => s.Name).IsRequired().HasMaxLength(200);
            e.Property(s => s.ContactEmail).HasMaxLength(200);
            e.HasIndex(s => s.Name);
        });

        // ── Product ──────────────────────────────────────────────────────────
        builder.Entity<Product>(e =>
        {
            e.HasKey(p => p.ProductId);
            e.Property(p => p.Name).IsRequired().HasMaxLength(200);
            e.Property(p => p.BaselinePrice).HasColumnType("numeric(18,2)");
            e.HasIndex(p => p.Category);
            e.HasIndex(p => p.Name);
        });

        // ── StorageLocation ───────────────────────────────────────────────────
        builder.Entity<StorageLocation>(e =>
        {
            e.HasKey(sl => sl.StorageLocationId);
            e.Property(sl => sl.Name).IsRequired().HasMaxLength(100);
            e.Property(sl => sl.LocationCode).IsRequired().HasMaxLength(20);
            e.HasIndex(sl => sl.LocationCode).IsUnique();
            e.Property(sl => sl.TargetTempMin).HasColumnType("numeric(5,1)");
            e.Property(sl => sl.TargetTempMax).HasColumnType("numeric(5,1)");
        });

        // ── Batch ─────────────────────────────────────────────────────────────
        builder.Entity<Batch>(e =>
        {
            e.HasKey(b => b.BatchId);
            e.Property(b => b.BatchNumber).IsRequired().HasMaxLength(50);
            e.HasIndex(b => b.BatchNumber).IsUnique();
            e.Property(b => b.QuantityOnHand).HasColumnType("numeric(18,3)");
            e.Property(b => b.StorageTempMin).HasColumnType("numeric(5,1)");
            e.Property(b => b.StorageTempMax).HasColumnType("numeric(5,1)");
            e.Property(b => b.FlashSalePrice).HasColumnType("numeric(18,2)");

            // FEFO: index on ExpiryDate for fast ascending queries
            e.HasIndex(b => new { b.ProductId, b.ExpiryDate, b.Status });

            // Concurrency token — random GUID bytes set on model construction
            e.Property(b => b.RowVersion)
                .IsRequired();

            e.HasOne(b => b.Product)
                .WithMany(p => p.Batches)
                .HasForeignKey(b => b.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(b => b.Supplier)
                .WithMany(s => s.Batches)
                .HasForeignKey(b => b.SupplierId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── TemperatureLog ────────────────────────────────────────────────────
        builder.Entity<TemperatureLog>(e =>
        {
            e.HasKey(t => t.LogId);
            e.Property(t => t.Temperature).HasColumnType("numeric(5,1)");
            e.HasIndex(t => new { t.BatchId, t.Timestamp });

            e.HasOne(t => t.Batch)
                .WithMany(b => b.TemperatureLogs)
                .HasForeignKey(t => t.BatchId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(t => t.StorageLocation)
                .WithMany(sl => sl.TemperatureLogs)
                .HasForeignKey(t => t.StorageLocationId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── PricingTier ───────────────────────────────────────────────────────
        builder.Entity<PricingTier>(e =>
        {
            e.HasKey(pt => pt.PricingTierId);
            e.Property(pt => pt.TierName).IsRequired().HasMaxLength(50);
            e.Property(pt => pt.MinVolumeThreshold).HasColumnType("numeric(18,2)");
            e.Property(pt => pt.DiscountPercentage).HasColumnType("numeric(5,4)");
            e.HasIndex(pt => pt.TierName).IsUnique();
        });

        // ── Organization ──────────────────────────────────────────────────────
        builder.Entity<Organization>(e =>
        {
            e.HasKey(o => o.OrganizationId);
            e.Property(o => o.Name).IsRequired().HasMaxLength(200);
            e.Property(o => o.RollingPurchaseVolume).HasColumnType("numeric(18,2)");

            e.HasOne(o => o.CurrentTier)
                .WithMany(pt => pt.Organizations)
                .HasForeignKey(o => o.CurrentTierId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ── ApplicationUser → Organization ────────────────────────────────────
        builder.Entity<ApplicationUser>(e =>
        {
            e.Property(u => u.FirstName).HasMaxLength(100);
            e.Property(u => u.LastName).HasMaxLength(100);

            e.HasOne(u => u.Organization)
                .WithMany(o => o.Users)
                .HasForeignKey(u => u.OrganizationId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ── Order ─────────────────────────────────────────────────────────────
        builder.Entity<Order>(e =>
        {
            e.HasKey(o => o.OrderId);
            e.Property(o => o.OrderNumber).IsRequired().HasMaxLength(50);
            e.HasIndex(o => o.OrderNumber).IsUnique();
            e.Property(o => o.TotalAmount).HasColumnType("numeric(18,2)");
            e.HasIndex(o => new { o.OrganizationId, o.CreatedAt });

            e.HasOne(o => o.Organization)
                .WithMany(org => org.Orders)
                .HasForeignKey(o => o.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(o => o.PlacedByUser)
                .WithMany()
                .HasForeignKey(o => o.PlacedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── OrderLine ─────────────────────────────────────────────────────────
        builder.Entity<OrderLine>(e =>
        {
            e.HasKey(ol => ol.OrderLineId);
            e.Property(ol => ol.QuantityOrdered).HasColumnType("numeric(18,3)");
            e.Property(ol => ol.UnitPrice).HasColumnType("numeric(18,2)");
            // LineTotal is computed in C#, not stored
            e.Ignore(ol => ol.LineTotal);

            e.HasOne(ol => ol.Order)
                .WithMany(o => o.OrderLines)
                .HasForeignKey(ol => ol.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(ol => ol.Product)
                .WithMany(p => p.OrderLines)
                .HasForeignKey(ol => ol.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── BatchAllocation ───────────────────────────────────────────────────
        builder.Entity<BatchAllocation>(e =>
        {
            e.HasKey(ba => ba.BatchAllocationId);
            e.Property(ba => ba.QuantityAllocated).HasColumnType("numeric(18,3)");

            e.HasOne(ba => ba.OrderLine)
                .WithMany(ol => ol.BatchAllocations)
                .HasForeignKey(ba => ba.OrderLineId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(ba => ba.Batch)
                .WithMany(b => b.BatchAllocations)
                .HasForeignKey(ba => ba.BatchId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── WastageLog ────────────────────────────────────────────────────────
        builder.Entity<WastageLog>(e =>
        {
            e.HasKey(wl => wl.WastageLogId);
            e.Property(wl => wl.QuantityLost).HasColumnType("numeric(18,3)");
            e.Property(wl => wl.EstimatedCostBasisValue).HasColumnType("numeric(18,2)");
            e.HasIndex(wl => new { wl.BatchId, wl.Timestamp });

            e.HasOne(wl => wl.Batch)
                .WithMany(b => b.WastageLogs)
                .HasForeignKey(wl => wl.BatchId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(wl => wl.ResponsibleStaff)
                .WithMany()
                .HasForeignKey(wl => wl.ResponsibleStaffId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
