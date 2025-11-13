using Microsoft.AspNetCore.SignalR;

public class NotificationHub : Hub
{
    public static int ConnectionCount = 0;
    private static readonly List<string> _activeInstances = new();
    private readonly string _instanceId;

    public NotificationHub(IConfiguration configuration)
    {
        _instanceId = Environment.MachineName;
    }

    public override async Task OnConnectedAsync()
    {
        ConnectionCount++;
        
        if (!_activeInstances.Contains(_instanceId))
            _activeInstances.Add(_instanceId);

        await Clients.Caller.SendAsync("ReceiveMessage", 
            $"Connected to instance: {_instanceId}. Total connections: {ConnectionCount}");
        
        await Clients.All.SendAsync("InstanceUpdate", new {
            instances = _activeInstances,
            totalConnections = ConnectionCount
        });

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        ConnectionCount--;
        var instanceConnections = ConnectionCount;
        if (instanceConnections <= 0)
            _activeInstances.Remove(_instanceId);

        await Clients.All.SendAsync("InstanceUpdate", new {
            instances = _activeInstances,
            totalConnections = ConnectionCount
        });

        await base.OnDisconnectedAsync(exception);
    }

    public async Task SendMessage(string user, string message)
    {
        await Clients.All.SendAsync("ReceiveMessage", 
            $"[{_instanceId}] {user}: {message}");
    }

    public async Task BroadcastNotification(string notification)
    {
        await Clients.All.SendAsync("ReceiveNotification", 
            $"[{_instanceId}] NOTIFICATION: {notification}");
    }

    public async Task GetInstanceInfo()
    {
        await Clients.Caller.SendAsync("InstanceInfo", new {
            instanceId = _instanceId,
            connections = ConnectionCount,
            timestamp = DateTime.UtcNow
        });
    }
}