import { BlobServiceClient } from "@azure/storage-blob";
import { ManagedIdentityCredential } from "@azure/identity";

const accountUrl = process.env.AZURE_STORAGE_URL;

const credential = new ManagedIdentityCredential();

const blobServiceClient = new BlobServiceClient(
    accountUrl,
    credential
);

const containerClient =
    blobServiceClient.getContainerClient("air-quality");

export { containerClient };