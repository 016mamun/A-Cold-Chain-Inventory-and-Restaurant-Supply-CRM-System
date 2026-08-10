using FreshFlow.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "WarehouseManager,ProcurementOfficer,SystemAdministrator")]
public class SuppliersController : ControllerBase
{
    private readonly FreshFlowDbContext _db;

    public SuppliersController(FreshFlowDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetSuppliers()
    {
        var suppliers = await _db.Suppliers
            .Select(s => new { s.SupplierId, s.Name, s.ContactName })
            .ToListAsync();
            
        return Ok(suppliers);
    }
}
