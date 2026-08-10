using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "WarehouseManager,SystemAdministrator")]
public class WasteLogsController : ControllerBase
{
    private readonly FreshFlowDbContext _db;

    public WasteLogsController(FreshFlowDbContext db) => _db = db;

    // GET /api/wastelogs
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? batchId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = _db.WastageLogs
            .Include(w => w.Batch).ThenInclude(b => b.Product)
            .Include(w => w.Batch).ThenInclude(b => b.Supplier)
            .Include(w => w.ResponsibleStaff)
            .AsQueryable();

        if (batchId.HasValue) query = query.Where(w => w.BatchId == batchId.Value);

        var total = await query.CountAsync();
        var logs = await query
            .OrderByDescending(w => w.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = logs });
    }

    // POST /api/wastelogs
    [HttpPost]
    public async Task<IActionResult> LogWastage([FromBody] CreateWastageLogRequest req)
    {
        var batch = await _db.Batches
            .Include(b => b.Product)
            .FirstOrDefaultAsync(b => b.BatchId == req.BatchId);

        if (batch is null) return NotFound(new { message = "Batch not found." });

        if (req.QuantityLost > batch.QuantityOnHand)
            return BadRequest(new { message = $"Quantity lost ({req.QuantityLost}) exceeds quantity on hand ({batch.QuantityOnHand})." });

        var staffId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            // Deduct from stock
            batch.QuantityOnHand -= req.QuantityLost;
            if (batch.QuantityOnHand <= 0)
            {
                batch.QuantityOnHand = 0;
                batch.Status = BatchStatus.Spoiled;
            }

            var log = new WastageLog
            {
                BatchId = req.BatchId,
                QuantityLost = req.QuantityLost,
                EstimatedCostBasisValue = req.QuantityLost * batch.Product.BaselinePrice,
                ResponsibleStaffId = staffId,
                ReasonCode = req.ReasonCode,
                Notes = req.Notes,
                Timestamp = DateTime.UtcNow
            };

            _db.WastageLogs.Add(log);
            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return CreatedAtAction(null, new { id = log.WastageLogId }, new
            {
                log.WastageLogId,
                log.EstimatedCostBasisValue,
                BatchStatus = batch.Status.ToString()
            });
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}

public record CreateWastageLogRequest(
    Guid BatchId, decimal QuantityLost, WastageReasonCode ReasonCode, string? Notes);
