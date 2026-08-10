using FreshFlow.API.Data;
using FreshFlow.API.Models;
using FreshFlow.API.Services;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;


namespace FreshFlow.Tests.Unit;

/// <summary>
/// Unit tests for the FEFO allocation logic in OrderService.
/// Uses EF Core InMemory provider — no PostgreSQL required.
/// </summary>
public class FefoAllocationTests
{
    private static FreshFlowDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<FreshFlowDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        return new FreshFlowDbContext(options);
    }

    private static (FreshFlowDbContext db, OrderService svc) CreateSut()
    {
        var db = CreateInMemoryDb();
        var pricingMock = new Mock<IPricingService>();
        pricingMock
            .Setup(p => p.GetEffectivePriceAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<Guid?>()))
            .ReturnsAsync((100m, 100m, 0m, false));

        var loggerMock = new Mock<ILogger<OrderService>>();
        var svc = new OrderService(db, pricingMock.Object, loggerMock.Object);
        return (db, svc);
    }

    // ─── Seed helpers ─────────────────────────────────────────────────────────

    private static async Task<(Guid orgId, Guid productId)> SeedBaseDataAsync(FreshFlowDbContext db)
    {
        var supplier = new Supplier { Name = "Test Supplier" };
        var product = new Product { Name = "Test Product", BaselinePrice = 100, Unit = "kg", Category = "Test" };
        var org = new Organization { Name = "Test Restaurant" };
        var user = new ApplicationUser { Id = "user-1", UserName = "user1@test.com", Email = "user1@test.com", FirstName = "Test", LastName = "User" };

        db.Suppliers.Add(supplier);
        db.Products.Add(product);
        db.Organizations.Add(org);
        db.Users.Add(user);
        await db.SaveChangesAsync();

        return (org.OrganizationId, product.ProductId);
    }

    // ─── Tests ────────────────────────────────────────────────────────────────

    [Fact]
    public async Task PlaceOrder_SingleBatch_FullyAllocated()
    {
        var (db, svc) = CreateSut();
        var (orgId, productId) = await SeedBaseDataAsync(db);

        var batch = new Batch
        {
            BatchNumber = "B001",
            ProductId = productId,
            SupplierId = db.Suppliers.First().SupplierId,
            HarvestOrPackDate = DateTime.UtcNow.AddDays(-2),
            ExpiryDate = DateTime.UtcNow.AddDays(5),
            ShelfLifeDays = 7,
            QuantityOnHand = 100,
            Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        db.Batches.Add(batch);
        await db.SaveChangesAsync();

        var request = new CreateOrderRequest(orgId, OrderType.B2B,
            [new(productId, 50)], null);

        var result = await svc.PlaceOrderAsync(request, "user-1");

        result.Should().NotBeNull();
        var updatedBatch = await db.Batches.FindAsync(batch.BatchId);
        updatedBatch!.QuantityOnHand.Should().Be(50);
    }

    [Fact]
    public async Task PlaceOrder_FEFO_EarlierExpiryConsumedFirst()
    {
        var (db, svc) = CreateSut();
        var (orgId, productId) = await SeedBaseDataAsync(db);
        var supplierId = db.Suppliers.First().SupplierId;

        // Batch A expires later
        var batchA = new Batch
        {
            BatchNumber = "B-LATER", ProductId = productId, SupplierId = supplierId,
            HarvestOrPackDate = DateTime.UtcNow.AddDays(-1),
            ExpiryDate = DateTime.UtcNow.AddDays(10),
            ShelfLifeDays = 11, QuantityOnHand = 100, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        // Batch B expires sooner — FEFO should consume this one first
        var batchB = new Batch
        {
            BatchNumber = "B-SOONER", ProductId = productId, SupplierId = supplierId,
            HarvestOrPackDate = DateTime.UtcNow.AddDays(-3),
            ExpiryDate = DateTime.UtcNow.AddDays(3),
            ShelfLifeDays = 6, QuantityOnHand = 100, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        db.Batches.AddRange(batchA, batchB);
        await db.SaveChangesAsync();

        var request = new CreateOrderRequest(orgId, OrderType.B2B, [new(productId, 60)], null);
        await svc.PlaceOrderAsync(request, "user-1");

        var updatedA = await db.Batches.FindAsync(batchA.BatchId);
        var updatedB = await db.Batches.FindAsync(batchB.BatchId);

        // Sooner batch should be depleted first
        updatedB!.QuantityOnHand.Should().Be(40, "FEFO: soonest expiry consumed first");
        updatedA!.QuantityOnHand.Should().Be(100, "later batch untouched when sooner batch had enough");
    }

    [Fact]
    public async Task PlaceOrder_SplitAcrossBatches_WhenOneBatchInsufficient()
    {
        var (db, svc) = CreateSut();
        var (orgId, productId) = await SeedBaseDataAsync(db);
        var supplierId = db.Suppliers.First().SupplierId;

        var batch1 = new Batch
        {
            BatchNumber = "B-SPLIT-1", ProductId = productId, SupplierId = supplierId,
            ExpiryDate = DateTime.UtcNow.AddDays(3), HarvestOrPackDate = DateTime.UtcNow,
            ShelfLifeDays = 3, QuantityOnHand = 30, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        var batch2 = new Batch
        {
            BatchNumber = "B-SPLIT-2", ProductId = productId, SupplierId = supplierId,
            ExpiryDate = DateTime.UtcNow.AddDays(6), HarvestOrPackDate = DateTime.UtcNow,
            ShelfLifeDays = 6, QuantityOnHand = 50, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        db.Batches.AddRange(batch1, batch2);
        await db.SaveChangesAsync();

        var request = new CreateOrderRequest(orgId, OrderType.B2B, [new(productId, 70)], null);
        await svc.PlaceOrderAsync(request, "user-1");

        var updated1 = await db.Batches.FindAsync(batch1.BatchId);
        var updated2 = await db.Batches.FindAsync(batch2.BatchId);

        updated1!.QuantityOnHand.Should().Be(0);
        updated2!.QuantityOnHand.Should().Be(10); // 50 - 40
    }

    [Fact]
    public async Task PlaceOrder_InsufficientStock_ThrowsInvalidOperation()
    {
        var (db, svc) = CreateSut();
        var (orgId, productId) = await SeedBaseDataAsync(db);

        var batch = new Batch
        {
            BatchNumber = "B-LOW", ProductId = productId, SupplierId = db.Suppliers.First().SupplierId,
            ExpiryDate = DateTime.UtcNow.AddDays(5), HarvestOrPackDate = DateTime.UtcNow,
            ShelfLifeDays = 5, QuantityOnHand = 10, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        db.Batches.Add(batch);
        await db.SaveChangesAsync();

        var request = new CreateOrderRequest(orgId, OrderType.B2B, [new(productId, 999)], null);

        await svc.Invoking(s => s.PlaceOrderAsync(request, "user-1"))
            .Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Insufficient stock*");
    }

    [Fact]
    public async Task PlaceOrder_ClosedBatch_IsSkippedByFefo()
    {
        var (db, svc) = CreateSut();
        var (orgId, productId) = await SeedBaseDataAsync(db);
        var supplierId = db.Suppliers.First().SupplierId;

        var closedBatch = new Batch
        {
            BatchNumber = "B-CLOSED", ProductId = productId, SupplierId = supplierId,
            ExpiryDate = DateTime.UtcNow.AddDays(2), HarvestOrPackDate = DateTime.UtcNow,
            ShelfLifeDays = 2, QuantityOnHand = 50, Status = BatchStatus.Closed, // CLOSED — should be skipped
            StorageTempMin = 0, StorageTempMax = 4
        };
        var activeBatch = new Batch
        {
            BatchNumber = "B-ACTIVE", ProductId = productId, SupplierId = supplierId,
            ExpiryDate = DateTime.UtcNow.AddDays(7), HarvestOrPackDate = DateTime.UtcNow,
            ShelfLifeDays = 7, QuantityOnHand = 100, Status = BatchStatus.Active,
            StorageTempMin = 0, StorageTempMax = 4
        };
        db.Batches.AddRange(closedBatch, activeBatch);
        await db.SaveChangesAsync();

        var request = new CreateOrderRequest(orgId, OrderType.B2B, [new(productId, 40)], null);
        await svc.PlaceOrderAsync(request, "user-1");

        var updatedClosed = await db.Batches.FindAsync(closedBatch.BatchId);
        var updatedActive = await db.Batches.FindAsync(activeBatch.BatchId);

        updatedClosed!.QuantityOnHand.Should().Be(50, "Closed batches must not be allocated");
        updatedActive!.QuantityOnHand.Should().Be(60);
    }
}
