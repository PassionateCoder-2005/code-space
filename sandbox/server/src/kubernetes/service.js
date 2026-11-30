import { k8sApi } from "./config.js";

export const createService = async (sandboxId) => {
    const serviceManifest = {
        metadata: {
            name: `sandbox-service-${sandboxId}`,
            labels: {
                sandboxId: sandboxId,
            },
        },
        spec: {
            selector: {
                sandboxId: sandboxId,
            },
            ports: [
                {
                    name: "http",
                    port: 80,
                    targetPort: 5173,
                    protocol: "TCP",
                },
                {
                    name: "agent-port",
                    port: 3000,
                    targetPort: 3000,
                    protocol: "TCP",
                }
            ],
            type: "ClusterIP",
        },
    };

    const response = await k8sApi.createNamespacedService({
        namespace: "default",
        body: serviceManifest,
    });

    return response;
};

export const deleteService = async (sandboxId) => {
    const response = await k8sApi.deleteNamespacedService({
        name: `sandbox-service-${sandboxId}`,
        namespace: "default",
    });
    return response;
};