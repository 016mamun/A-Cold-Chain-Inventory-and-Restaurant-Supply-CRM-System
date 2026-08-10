using FreshFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SalesAgent,ProcurementOfficer,SystemAdministrator,WarehouseManager")]
public class AnalyticsController : ControllerBase
{
    private readonly IAnalyticsService _analytics;

    public AnalyticsController(IAnalyticsService analytics) => _analytics = analytics;

    // GET /api/analytics/dashboard
    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var summary = await _analytics.GetDashboardSummaryAsync();
        return Ok(summary);
    }

    // GET /api/analytics/vendor-spoilage?from=...&to=...
    [HttpGet("vendor-spoilage")]
    public async Task<IActionResult> GetVendorSpoilage(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var start = from ?? DateTime.UtcNow.AddMonths(-3);
        var end = to ?? DateTime.UtcNow;
        var data = await _analytics.GetVendorSpoilageAsync(start, end);
        return Ok(data);
    }

    // GET /api/analytics/monthly-demand?months=12
    [HttpGet("monthly-demand")]
    public async Task<IActionResult> GetMonthlyDemand([FromQuery] int months = 12)
    {
        var data = await _analytics.GetMonthlyDemandAsync(months);
        return Ok(data);
    }
}
