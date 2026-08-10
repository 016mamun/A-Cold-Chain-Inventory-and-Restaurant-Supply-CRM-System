using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BatchesController : ControllerBase
{
    private readonly FreshFlowDbContext _db;

    public BatchesController(FreshFlowDbContext db) => _db = db;

    // GET /api/batches
    [HttpGet]
    [Authorize(Roles = "WarehouseManager,SalesAgent,SystemAdministrator")]
    public async Task<IActionResult> GetAll(
        [FromQuery] BatchStatus? status,
        [FromQuery] Guid? productId,
        [FromQuery] Guid? supplierId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = _db.Batches
            .Include(b => b.Product)
            .Include(b => b.Supplier)
            .AsQueryable();

        if (status.HasValue) query = query.Where(b => b.Status == status.Value);
        if (productId.HasValue) query = query.Where(b => b.ProductId == productId.Value);
        if (supplierId.HasValue) query = query.Where(b => b.SupplierId == supplierId.Value);

        var total = await query.CountAsync();
        var batches = await query
            .OrderBy(b => b.ExpiryDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(b => new
            {
                b.BatchId, b.BatchNumber,
                ProductName = b.Product.Name,
                SupplierName = b.Supplier.Name,
                b.HarvestOrPackDate, b.ExpiryDate, b.QuantityOnHand,
                Status = b.Status.ToString(),
                b.FlashSalePrice, b.StorageTempMin, b.StorageTempMax
            })
            .ToListAsync();

        var now = DateTime.UtcNow;
        var batchDtos = batches.Select(b => new BatchDto(
                b.BatchId, b.BatchNumber, b.ProductName, b.SupplierName,
                b.HarvestOrPackDate, b.ExpiryDate, b.QuantityOnHand,
                b.Status, b.FlashSalePrice,
                b.StorageTempMin, b.StorageTempMax,
                (int)(b.ExpiryDate - now).TotalDays))
            .ToList();

        return Ok(new { total, page, pageSize, data = batchDtos });
    }

    // GET /api/batches/{id}
    [HttpGet("{id:guid}")]
    [Authorize(Roles = "WarehouseManager,SalesAgent,SystemAdministrator")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var batch = await _db.Batches
            .Include(b => b.Product)
            .Include(b => b.Supplier)
            .Include(b => b.TemperatureLogs.OrderByDescending(t => t.Timestamp).Take(10))
            .FirstOrDefaultAsync(b => b.BatchId == id);

        if (batch is null) return NotFound();
        return Ok(batch);
    }

    // POST /api/batches (Warehouse intake form)
    [HttpPost]
    [Authorize(Roles = "WarehouseManager,SystemAdministrator")]
    public async Task<IActionResult> Create([FromBody] CreateBatchRequest req)
    {
        var utcHarvestDate = DateTime.SpecifyKind(req.HarvestOrPackDate, DateTimeKind.Utc);
        var expiryDate = utcHarvestDate.AddDays(req.ShelfLifeDays);
        var count = await _db.Batches.CountAsync(b => b.CreatedAt.Date == DateTime.UtcNow.Date) + 1;
        var batchNumber = $"BATCH-{DateTime.UtcNow:yyyyMMdd}-{count:D3}";

        var batch = new Batch
        {
            BatchNumber = batchNumber,
            ProductId = req.ProductId,
            SupplierId = req.SupplierId,
            HarvestOrPackDate = utcHarvestDate,
            ShelfLifeDays = req.ShelfLifeDays,
            ExpiryDate = expiryDate,
            StorageTempMin = req.StorageTempMin,
            StorageTempMax = req.StorageTempMax,
            QuantityOnHand = req.Quantity,
            Status = BatchStatus.Active
        };

        _db.Batches.Add(batch);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = batch.BatchId }, new { batch.BatchId, batch.BatchNumber });
    }

    // PATCH /api/batches/{id}/status
    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "WarehouseManager,SystemAdministrator")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateStatusRequest req)
    {
        var batch = await _db.Batches.FindAsync(id);
        if (batch is null) return NotFound();

        batch.Status = req.Status;
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

// ─── DTOs ──────────────────────────────────────────────────────────────────────

public record BatchDto(
    Guid BatchId, string BatchNumber, string ProductName, string SupplierName,
    DateTime HarvestOrPackDate, DateTime ExpiryDate, decimal QuantityOnHand,
    string Status, decimal? FlashSalePrice, decimal StorageTempMin, decimal StorageTempMax,
    int DaysUntilExpiry);

public record CreateBatchRequest(
    Guid ProductId, Guid SupplierId, DateTime HarvestOrPackDate,
    int ShelfLifeDays, decimal StorageTempMin, decimal StorageTempMax, decimal Quantity);

public record UpdateStatusRequest(BatchStatus Status);
