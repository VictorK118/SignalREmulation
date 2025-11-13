using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace NotificationService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotificationController : ControllerBase
{
    private readonly IHubContext<NotificationHub> _hubContext;
    private readonly string _instanceId;

    public NotificationController(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
        _instanceId = Environment.MachineName;
    }

    [HttpPost("broadcast")]
    public async Task<IActionResult> BroadcastNotification([FromBody] string message)
    {
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", 
            $"[{_instanceId}] BROADCAST: {message}");
        
        return Ok(new { 
            status = "Notification sent", 
            instance = _instanceId,
            timestamp = DateTime.UtcNow
        });
    }

    [HttpGet("status")]
    public IActionResult GetStatus()
    {
        return Ok(new { 
            service = "NotificationService",
            instance = _instanceId,
            status = "Running",
            connections = NotificationHub.ConnectionCount,
            timestamp = DateTime.UtcNow
        });
    }

    [HttpGet("stress")]
    public async Task<IActionResult> StressTest()
    {
        var tasks = new List<Task>();
        for (int i = 0; i < 10; i++)
        {
            tasks.Add(_hubContext.Clients.All.SendAsync("ReceiveNotification", 
                $"[{_instanceId}] STRESS TEST: Message {i}"));
        }
        
        await Task.WhenAll(tasks);
        
        return Ok(new { 
            status = "Stress test completed", 
            instance = _instanceId,
            messagesSent = 10
        });
    }
}