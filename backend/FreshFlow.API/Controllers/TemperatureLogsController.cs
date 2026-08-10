using FreshFlow.API.Data;
using FreshFlow.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "WarehouseManager,SystemAdministrator")]
public class TemperatureLogsController : ControllerBase
{
    private readonly FreshFlowDbContext _db;

    public TemperatureLogsController(FreshFlowDbContext db) => _db = db;

    // GET /api/temperaturelogs?batchId=...
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? batchId, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        var query = _db.TemperatureLogs
            .Include(t => t.Batch)
            .Include(t => t.StorageLocation)
            .AsQueryable();

        if (batchId.HasValue) query = query.Where(t => t.BatchId == batchId.Value);

        var total = await query.CountAsync();
        var logs = await query
            .OrderByDescending(t => t.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = logs });
    }

    // POST /api/temperaturelogs
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTempLogRequest req)
    {
        var batch = await _db.Batches.FindAsync(req.BatchId);
        if (batch is null) return NotFound(new { message = "Batch not found." });

        var location = await _db.StorageLocations.FindAsync(req.StorageLocationId);
        if (location is null) return NotFound(new { message = "Storage location not found." });

        // Warn if temperature is outside batch's acceptable band
        bool isOutOfRange = req.Temperature < batch.StorageTempMin || req.Temperature > batch.StorageTempMax;

        var log = new TemperatureLog
        {
            BatchId = req.BatchId,
            StorageLocationId = req.StorageLocationId,
            Temperature = req.Temperature,
            Timestamp = req.Timestamp ?? DateTime.UtcNow,
            Notes = req.Notes
        };

        _db.TemperatureLogs.Add(log);
        await _db.SaveChangesAsync();

        return CreatedAtAction(null, new { id = log.LogId }, new
        {
            log.LogId,
            log.Temperature,
            log.Timestamp,
            isOutOfRange,
            alert = isOutOfRange
                ? $"⚠️ Temperature {req.Temperature}°C is outside acceptable range [{batch.StorageTempMin}–{batch.StorageTempMax}°C]"
                : null
        });
    }
}

public record CreateTempLogRequest(
    Guid BatchId, Guid StorageLocationId, decimal Temperature,
    DateTime? Timestamp, string? Notes);
