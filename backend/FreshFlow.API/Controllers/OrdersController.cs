using FreshFlow.API.Data;
using FreshFlow.API.Models;
using FreshFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly FreshFlowDbContext _db;

    public OrdersController(IOrderService orderService, FreshFlowDbContext db)
    {
        _orderService = orderService;
        _db = db;
    }

    // POST /api/orders
    [HttpPost]
    [Authorize(Roles = "SalesAgent,RestaurantClient,SystemAdministrator")]
    public async Task<IActionResult> PlaceOrder([FromBody] CreateOrderRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        try
        {
            var result = await _orderService.PlaceOrderAsync(request, userId);
            return CreatedAtAction(nameof(GetById), new { id = result.OrderId }, result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // GET /api/orders
    [HttpGet]
    [Authorize(Roles = "SalesAgent,SystemAdministrator,WarehouseManager")]
    public async Task<IActionResult> GetAll(
        [FromQuery] OrderStatus? status,
        [FromQuery] Guid? organizationId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = _db.Orders
            .Include(o => o.Organization)
            .Include(o => o.OrderLines).ThenInclude(ol => ol.Product)
            .AsQueryable();

        if (status.HasValue) query = query.Where(o => o.Status == status.Value);
        if (organizationId.HasValue) query = query.Where(o => o.OrganizationId == organizationId.Value);

        var total = await query.CountAsync();
        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = orders });
    }

    // GET /api/orders/my
    [HttpGet("my")]
    [Authorize(Roles = "RestaurantClient")]
    public async Task<IActionResult> GetMyOrders([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var orgIdClaim = User.FindFirstValue("organizationId");
        if (!Guid.TryParse(orgIdClaim, out var orgId)) return Forbid();

        var query = _db.Orders
            .Include(o => o.OrderLines).ThenInclude(ol => ol.Product)
            .Where(o => o.OrganizationId == orgId);

        var total = await query.CountAsync();
        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = orders });
    }

    // GET /api/orders/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var order = await _db.Orders
            .Include(o => o.Organization)
            .Include(o => o.PlacedByUser)
            .Include(o => o.OrderLines)
                .ThenInclude(ol => ol.Product)
            .Include(o => o.OrderLines)
                .ThenInclude(ol => ol.BatchAllocations)
                    .ThenInclude(ba => ba.Batch)
            .FirstOrDefaultAsync(o => o.OrderId == id);

        if (order is null) return NotFound();
        return Ok(order);
    }

    // PATCH /api/orders/{id}/status
    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "SalesAgent,SystemAdministrator")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateOrderStatusRequest req)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order is null) return NotFound();

        order.Status = req.Status;
        if (req.Status == OrderStatus.Delivered) order.DeliveredAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record UpdateOrderStatusRequest(OrderStatus Status);
