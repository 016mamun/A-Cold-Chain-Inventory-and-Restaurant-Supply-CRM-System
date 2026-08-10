using FreshFlow.API.Data;
using FreshFlow.API.Models;
using FreshFlow.API.Services;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;


namespace FreshFlow.Tests.Concurrency;

/// <summary>
/// Stress test: fires N concurrent order requests against a low-stock batch and
/// asserts that QuantityOnHand never goes negative (no double-allocation).
///
/// Uses EF Core InMemory which doesn't support true DB-level row-locking, so this
/// test validates the optimistic concurrency retry logic.
/// For full PostgreSQL-level concurrency testing, run against a real DB.
/// </summary>
public class ConcurrencyStressTests
{
    private static FreshFlowDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<FreshFlowDbContext>()
            .UseInMemoryDatabase(name)
            .Options;
        return new FreshFlowDbContext(options);
    }

    [Fact]
    public async Task ConcurrentOrders_NeverOverAllocate()
    {
        const string dbName = "concurrency-test-db";
        const int totalStock = 10;
        const int concurrentOrders = 20; // 20 orders each wanting 1 unit of 10-unit stock

        // Seed shared data using one context
        Guid orgId, productId, batchId;
        await using (var seedDb = CreateDb(dbName))
        {
            var supplier = new Supplier { Name = "Concurrent Supplier" };
            var product = new Product { Name = "Concurrent Product", BaselinePrice = 100, Unit = "kg", Category = "Test" };
            var org = new Organization { Name = "Concurrent Restaurant" };
            var user = new ApplicationUser { Id = "concurrent-user", UserName = "cu@test.com", Email = "cu@test.com", FirstName = "C", LastName = "U" };

            seedDb.Suppliers.Add(supplier);
            seedDb.Products.Add(product);
            seedDb.Organizations.Add(org);
            seedDb.Users.Add(user);

            var batch = new Batch
            {
                BatchNumber = "CONC-001",
                ProductId = product.ProductId,
                SupplierId = supplier.SupplierId,
                HarvestOrPackDate = DateTime.UtcNow,
                ExpiryDate = DateTime.UtcNow.AddDays(5),
                ShelfLifeDays = 5,
                QuantityOnHand = totalStock,
                Status = BatchStatus.Active,
                StorageTempMin = 0,
                StorageTempMax = 4
            };
            seedDb.Batches.Add(batch);
            await seedDb.SaveChangesAsync();

            orgId = org.OrganizationId;
            productId = product.ProductId;
            batchId = batch.BatchId;
        }

        // Fire concurrent orders
        var tasks = Enumerable.Range(0, concurrentOrders).Select(async _ =>
        {
            await using var db = CreateDb(dbName);
            var pricingMock = new Mock<IPricingService>();
            pricingMock
                .Setup(p => p.GetEffectivePriceAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<Guid?>()))
                .ReturnsAsync((100m, 100m, 0m, false));
            var logger = new Mock<ILogger<OrderService>>();
            var svc = new OrderService(db, pricingMock.Object, logger.Object);

            try
            {
                var req = new CreateOrderRequest(orgId, OrderType.B2B, [new(productId, 1)], null);
                await svc.PlaceOrderAsync(req, "concurrent-user");
                return true;
            }
            catch (InvalidOperationException)
            {
                return false; // Expected: insufficient stock once depleted
            }
        });

        var results = await Task.WhenAll(tasks);

        // Check final stock
        await using var checkDb = CreateDb(dbName);
        var finalBatch = await checkDb.Batches.FindAsync(batchId);

        var successCount = results.Count(r => r);
        successCount.Should().BeLessOrEqualTo(totalStock,
            "more orders succeeded than there was stock — double allocation detected!");
        finalBatch!.QuantityOnHand.Should().BeGreaterOrEqualTo(0,
            "QuantityOnHand must never go negative");
    }
}
