using FreshFlow.API.Models;
using FreshFlow.API.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace FreshFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly ITokenService _tokenService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        ITokenService tokenService,
        ILogger<AuthController> logger)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _tokenService = tokenService;
        _logger = logger;
    }

    // POST /api/auth/login
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || !user.IsActive)
            return Unauthorized(new { message = "Invalid credentials." });

        var result = await _signInManager.CheckPasswordSignInAsync(user, request.Password, false);
        if (!result.Succeeded)
            return Unauthorized(new { message = "Invalid credentials." });

        var roles = await _userManager.GetRolesAsync(user);
        var token = _tokenService.GenerateToken(user, roles);

        return Ok(new LoginResponse(
            token,
            user.Id,
            user.Email!,
            user.FirstName,
            user.LastName,
            roles.ToList(),
            user.OrganizationId));
    }

    // POST /api/auth/register (SystemAdministrator only — use seed for prod)
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FirstName = request.FirstName,
            LastName = request.LastName,
            OrganizationId = request.OrganizationId,
            EmailConfirmed = true
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

        if (!string.IsNullOrWhiteSpace(request.Role))
            await _userManager.AddToRoleAsync(user, request.Role);

        _logger.LogInformation("User {Email} registered with role {Role}.", request.Email, request.Role);
        return Ok(new { userId = user.Id, email = user.Email });
    }

    // GET /api/auth/me
    [HttpGet("me")]
    [Microsoft.AspNetCore.Authorization.Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user is null) return Unauthorized();
        var roles = await _userManager.GetRolesAsync(user);
        return Ok(new { user.Id, user.Email, user.FirstName, user.LastName, roles, user.OrganizationId });
    }
}

// ─── Request/Response DTOs ────────────────────────────────────────────────────

public record LoginRequest(string Email, string Password);

public record LoginResponse(
    string Token,
    string UserId,
    string Email,
    string FirstName,
    string LastName,
    List<string> Roles,
    Guid? OrganizationId);

public record RegisterRequest(
    string Email,
    string Password,
    string FirstName,
    string LastName,
    string? Role,
    Guid? OrganizationId);
