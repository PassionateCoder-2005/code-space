import { k8sApi } from "./config.js";

export const createPod=async (sandboxId,projectId)=>{
    const podManifest = {
        metadata: {
            name: `sandbox-${sandboxId}`,
            labels: {
                sandboxId: sandboxId,
            },
        },
        spec: {
            volumes: [
                {
                    name: "workspace-volume",
                    emptyDir: {},
                },
            ],
            initContainers: [
                {
                    name: "init-container",
                    image: "template",
                    imagePullPolicy: "IfNotPresent",
                    command: ["sh", "-c", "cp -r /workspace/. /seed/"],
                    volumeMounts: [
                        {
                            name: "workspace-volume",
                            mountPath: "/seed",
                        },
                    ],
                },
            ],
            containers: [
                {   
                   image:"template",
                   imagePullPolicy:"IfNotPresent",
                   name:"sandbox-container",
                   resources: {
                    limits: {
                        cpu: "500m",
                        memory: "1Gi",
                    },
                    requests: {
                        cpu: "250m",
                        memory: "500Mi",
                    },
                },
                ports: [
                    {
                        containerPort: 5173,
                        name: "http",
                    },
                ],
                volumeMounts: [
                    {
                        name: "workspace-volume",
                        mountPath: "/workspace",
                    },
                ],
            },
            {
                 image:"agent",
                 imagePullPolicy:"IfNotPresent",
                 name:"agent-container",
                    resources: {
                    limits: {
                        cpu: "500m",
                        memory: "1Gi",
                    },
                    requests: {
                        cpu: "250m",
                        memory: "500Mi",
                    },
                },
                ports: [
                    {
                        containerPort: 3000,
                        name: "http",
                    },
                ],
                volumeMounts: [
                    {
                        name: "workspace-volume",
                        mountPath: "/workspace",
                    },
                ],
            },
            {
                image:"sync-agent",
                imagePullPolicy:"IfNotPresent",
                name:"sync-agent-container",
                resources: {
                    limits: {
                        cpu: "500m",
                        memory: "1Gi",
                    },
                    requests: {
                        cpu: "250m",
                        memory: "500Mi",
                    },
                },
                ports: [
                    {
                        containerPort: 3001,
                        name: "http",
                    },
                ],
                volumeMounts: [
                    {
                        name: "workspace-volume",
                        mountPath: "/workspace",
                    },
                ],
                env: [
                    {
                        name: "PROJECT_ID",
                        value: projectId,
                    },
                    {
                        name: "AWS_ACCESS_KEY_ID",
                        valueFrom: {
                            secretKeyRef: {
                                name: "aws",
                                key: "AWS_ACCESS_KEY_ID",
                            },
                        },
                        
                    },
                    {
                        name: "AWS_SECRET_ACCESS_KEY",
                        valueFrom: {
                            secretKeyRef: {
                                name: "aws",
                                key: "AWS_SECRET_ACCESS_KEY",
                            },
                        },
                    },
                    {
                        name: "AWS_REGION",
                        valueFrom: {
                            secretKeyRef: {
                                name: "aws",
                                key: "AWS_REGION",
                            },
                        },
                    }
                ],
            }
            ]
            }
 }
     const response = await k8sApi.createNamespacedPod({
        namespace: "default",
        body: podManifest,
     })
     return response

}


export const deletePod=async (sandboxId)=>{
    const response=await k8sApi.deleteNamespacedPod({
        name:`sandbox-${sandboxId}`,
        namespace:"default"
    },{
        gracePeriodSeconds:0,
    })
    return response

    };