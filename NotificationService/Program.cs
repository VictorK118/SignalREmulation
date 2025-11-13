var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

var app = builder.Build();

app.UseCors("AllowAll");
app.UseRouting();
app.UseAuthorization();

app.MapControllers();
app.MapHub<NotificationHub>("/ws/notifications");

app.MapGet("/health", () => new { 
    status = "Healthy", 
    service = "NotificationService",
    instance = Environment.MachineName,
    timestamp = DateTime.UtcNow
});

app.MapGet("/", () => new {
    service = "Notification Service",
    instance = Environment.MachineName,
    environment = app.Environment.EnvironmentName,
    timestamp = DateTime.UtcNow,
    connections = NotificationHub.ConnectionCount
});

app.Run();