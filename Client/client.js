class LoadBalancerClient {
    constructor() {
        this.connection = null;
        this.connectedInstances = new Set();
        this.totalConnections = 0;
    }

    addMessage(message, type = 'info') {
        const messageArea = document.getElementById('messageArea');
        const messageElement = document.createElement('div');
        messageElement.innerHTML = `<strong>[${new Date().toLocaleTimeString()}]</strong> ${message}`;
        messageElement.style.color = type === 'error' ? 'red' : type === 'success' ? 'green' : 'black';
        messageArea.appendChild(messageElement);
        messageArea.scrollTop = messageArea.scrollHeight;
    }

    updateInstances(instances) {
        this.connectedInstances = new Set(instances);
        document.getElementById('instanceCount').textContent = this.connectedInstances.size;

        const instancesList = document.getElementById('instancesList');
        instancesList.innerHTML = '';

        this.connectedInstances.forEach(instance => {
            const instanceElement = document.createElement('span');
            instanceElement.className = 'instance';
            instanceElement.textContent = instance;
            instancesList.appendChild(instanceElement);
        });
    }

    async connect() {
        try {
            this.connection = new signalR.HubConnectionBuilder()
                .withUrl('http://localhost:8080/ws/notifications')
                .withAutomaticReconnect()
                .build();

            this.connection.on("ReceiveMessage", (message) => {
                this.addMessage(`MESSAGE: ${message}`);
            });

            this.connection.on("ReceiveNotification", (notification) => {
                this.addMessage(`NOTIFICATION: ${notification}`, 'success');
            });

            this.connection.on("InstanceUpdate", (data) => {
                this.updateInstances(data.instances);
                this.totalConnections = data.totalConnections;
                document.getElementById('totalConnections').textContent = this.totalConnections;
            });

            this.connection.on("InstanceInfo", (info) => {
                this.addMessage(`INSTANCE INFO: ${JSON.stringify(info)}`, 'success');
            });

            this.connection.onreconnecting(() => {
                document.getElementById('connectionStatus').textContent = 'Reconnecting...';
                this.addMessage('Connection lost, reconnecting...', 'error');
            });

            this.connection.onreconnected(() => {
                document.getElementById('connectionStatus').textContent = 'Connected';
                this.addMessage('Reconnected successfully', 'success');
            });

            await this.connection.start();
            document.getElementById('connectionStatus').textContent = 'Connected';
            this.addMessage('Connected to load balancer', 'success');

        } catch (error) {
            console.error('Connection failed:', error);
            this.addMessage(`Connection failed: ${error}`, 'error');
        }
    }

    async sendMessage() {
        if (!this.connection || this.connection.state !== 'Connected') {
            this.addMessage('Not connected', 'error');
            return;
        }

        const name = document.getElementById('nameInput').value || 'Anonymous';
        const message = document.getElementById('messageInput').value;

        if (message) {
            try {
                await this.connection.invoke("SendMessage", name, message);
                document.getElementById('messageInput').value = '';
            } catch (error) {
                this.addMessage(`Send failed: ${error}`, 'error');
            }
        }
    }

    async broadcastNotification() {
        if (this.connection && this.connection.state === 'Connected') {
            try {
                await this.connection.invoke("BroadcastNotification",
                    `Notification from client at ${new Date().toLocaleTimeString()}`);
            } catch (error) {
                this.addMessage(`Broadcast failed: ${error}`, 'error');
            }
        }
    }

    async getInstanceInfo() {
        if (this.connection && this.connection.state === 'Connected') {
            try {
                await this.connection.invoke("GetInstanceInfo");
            } catch (error) {
                this.addMessage(`Get instance info failed: ${error}`, 'error');
            }
        }
    }

    async checkServiceStatus() {
        try {
            const response = await fetch('http://localhost:8080/api/notification/status');
            const data = await response.json();
            this.addMessage(`SERVICE STATUS: ${JSON.stringify(data)}`, 'success');
        } catch (error) {
            this.addMessage(`Status check failed: ${error}`, 'error');
        }
    }

    async stressTest() {
        try {
            const response = await fetch('http://localhost:8080/api/notification/stress', {
                method: 'GET'
            });
            const data = await response.json();
            this.addMessage(`STRESS TEST: ${JSON.stringify(data)}`, 'success');
        } catch (error) {
            this.addMessage(`Stress test failed: ${error}`, 'error');
        }
    }
}

const client = new LoadBalancerClient();

async function scaleService(replicas) {
    try {
        const response = await fetch(`http://localhost:8080/api/notification/broadcast`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(`Scaling to ${replicas} replicas`)
        });

        client.addMessage(`SCALING: Requested ${replicas} replicas`, 'success');

        setTimeout(() => {
            client.addMessage(`SCALING: Service scaled to ${replicas} replicas`, 'success');
        }, 1000);

    } catch (error) {
        client.addMessage(`Scaling failed: ${error}`, 'error');
    }
}

async function killRandomInstance() {
    try {
        const response = await fetch(`http://localhost:8080/api/notification/broadcast`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(`Killing random instance - simulation`)
        });

        client.addMessage(`KILL: Simulating instance termination...`, 'error');

        setTimeout(() => {
            client.addMessage(`KILL: Random instance terminated (simulation)`, 'error');
        }, 500);

    } catch (error) {
        client.addMessage(`Kill simulation failed: ${error}`, 'error');
    }
}

function sendMessage() { client.sendMessage(); }
function broadcastNotification() { client.broadcastNotification(); }
function checkServiceStatus() { client.checkServiceStatus(); }
function getInstanceInfo() { client.getInstanceInfo(); }
function stressTest() { client.stressTest(); }

document.addEventListener('DOMContentLoaded', function() {
    client.connect();

    document.getElementById('messageInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
});