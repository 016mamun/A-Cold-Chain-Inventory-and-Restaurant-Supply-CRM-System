using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Services;

// ─── DTOs ──────────────────────────────────────────────────────────────────────

public record CreateOrderRequest(
    Guid OrganizationId,
    OrderType OrderType,
    List<OrderLineRequest> Lines,
    string? Notes
);

public record OrderLineRequest(Guid ProductId, decimal Quantity);

public record OrderResult(Guid OrderId, string OrderNumber, decimal TotalAmount, string Status);

// ─── Interface ─────────────────────────────────────────────────────────────────

public interface IOrderService
{
    /// <summary>
    /// Creates an order with FEFO batch allocation.
    /// The entire operation runs inside a single DB transaction.
    /// Optimistic concurrency on Batch.RowVersion prevents double-allocation.
    /// </summary>
    Task<OrderResult> PlaceOrderAsync(CreateOrderRequest request, string placedByUserId);
}

// ─── Implementation ────────────────────────────────────────────────────────────

public class OrderService : IOrderService
{
    private readonly FreshFlowDbContext _db;
    private readonly IPricingService _pricing;
    private readonly ILogger<OrderService> _logger;

    public OrderService(FreshFlowDbContext db, IPricingService pricing, ILogger<OrderService> logger)
    {
        _db = db;
        _pricing = pricing;
        _logger = logger;
    }

    public async Task<OrderResult> PlaceOrderAsync(CreateOrderRequest request, string placedByUserId)
    {
        await using var tx = await _db.Database.BeginTransactionAsync();

        try
        {
            var orgId = request.OrganizationId;
            if (orgId == Guid.Empty)
            {
                var firstOrg = await _db.Organizations.FirstOrDefaultAsync();
                if (firstOrg != null) orgId = firstOrg.OrganizationId;
            }

            var order = new Order
            {
                OrganizationId = orgId,
                PlacedByUserId = placedByUserId,
                OrderType = request.OrderType,
                Notes = request.Notes,
                OrderNumber = await GenerateOrderNumberAsync(),
                Status = OrderStatus.Confirmed,
                ConfirmedAt = DateTime.UtcNow
            };

            decimal orderTotal = 0;
            var orderLines = new List<OrderLine>();

            foreach (var lineReq in request.Lines)
            {
                var (baseline, effectivePrice, _, _) = await _pricing
                    .GetEffectivePriceAsync(lineReq.ProductId, orgId);

                var orderLine = new OrderLine
                {
                    ProductId = lineReq.ProductId,
                    QuantityOrdered = lineReq.Quantity,
                    UnitPrice = effectivePrice
                };

                // FEFO allocation
                var allocations = await AllocateFefoAsync(lineReq.ProductId, lineReq.Quantity, orderLine);
                orderLine.BatchAllocations = allocations;
                orderLines.Add(orderLine);
                orderTotal += orderLine.QuantityOrdered * orderLine.UnitPrice;
            }

            order.OrderLines = orderLines;
            order.TotalAmount = Math.Round(orderTotal, 2);

            _db.Orders.Add(order);
            await _db.SaveChangesAsync(); // Will throw DbUpdateConcurrencyException if RowVersion conflict
            await tx.CommitAsync();

            _logger.LogInformation("Order {OrderNumber} placed successfully.", order.OrderNumber);
            return new OrderResult(order.OrderId, order.OrderNumber, order.TotalAmount, order.Status.ToString());
        }
        catch (DbUpdateConcurrencyException ex)
        {
            await tx.RollbackAsync();
            _logger.LogWarning(ex, "Concurrency conflict during order placement — retrying is safe.");
            throw new InvalidOperationException("Stock was updated by another request. Please retry.", ex);
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    /// <summary>
    /// FEFO: Allocates stock from eligible batches ordered by ExpiryDate ASC.
    /// Splits allocation across multiple batches if one batch cannot cover the full quantity.
    /// Decrements QuantityOnHand in-memory; EF Core will write the UPDATE with the
    /// WHERE RowVersion = &lt;original&gt; clause, catching concurrent writes.
    /// </summary>
    private async Task<List<BatchAllocation>> AllocateFefoAsync(
        Guid productId, decimal requiredQty, OrderLine orderLine)
    {
        // Lock-aware FEFO query: only Active and FlashSale batches, ordered by ExpiryDate ASC
        var eligibleBatches = await _db.Batches
            .Where(b => b.ProductId == productId
                     && b.QuantityOnHand > 0
                     && (b.Status == BatchStatus.Active || b.Status == BatchStatus.FlashSale))
            .OrderBy(b => b.ExpiryDate)
            .ToListAsync();

        var totalAvailable = eligibleBatches.Sum(b => b.QuantityOnHand);
        if (totalAvailable < requiredQty)
            throw new InvalidOperationException(
                $"Insufficient stock for product {productId}. Required: {requiredQty}, Available: {totalAvailable}.");

        var allocations = new List<BatchAllocation>();
        var remaining = requiredQty;

        foreach (var batch in eligibleBatches)
        {
            if (remaining <= 0) break;

            var take = Math.Min(batch.QuantityOnHand, remaining);
            batch.QuantityOnHand -= take;

            // Close batch if fully depleted
            if (batch.QuantityOnHand == 0)
                batch.Status = BatchStatus.Closed;

            allocations.Add(new BatchAllocation
            {
                BatchId = batch.BatchId,
                QuantityAllocated = take,
                OrderLine = orderLine
            });

            remaining -= take;
        }

        return allocations;
    }

    private async Task<string> GenerateOrderNumberAsync()
    {
        var today = DateTime.UtcNow.ToString("yyyyMMdd");
        var count = await _db.Orders.CountAsync(o => o.CreatedAt.Date == DateTime.UtcNow.Date) + 1;
        return $"ORD-{today}-{count:D4}";
    }
}
