using FreshFlow.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "WarehouseManager,ProcurementOfficer,SystemAdministrator,SalesAgent")]
public class ProductsController : ControllerBase
{
    private readonly FreshFlowDbContext _db;

    public ProductsController(FreshFlowDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetProducts()
    {
        var products = await _db.Products
            .Select(p => new { p.ProductId, p.Name, p.Category, p.Unit })
            .ToListAsync();
            
        return Ok(products);
    }
}
