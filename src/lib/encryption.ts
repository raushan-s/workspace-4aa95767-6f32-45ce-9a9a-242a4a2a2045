import {
  KMSClient,
  GenerateDataKeyCommand,
  DecryptCommand,
  GenerateDataKeyCommandInput,
  DecryptCommandInput,
} from '@aws-sdk/client-kms'
import crypto from 'crypto'

/**
 * KMS Envelope Encryption Utilities
 * Uses AWS KMS for data key management and AES-GCM for actual data encryption
 */

// Types
export interface EncryptedData {
  ciphertextBlob: string // base64 encoded encrypted data
  encryptedDataKey: string // base64 encoded KMS-encrypted data key
  kmsKeyId: string // KMS CMK ARN
}

export interface DecryptionResult {
  plaintext: Buffer
}

// Constants
const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12 // 96 bits for GCM
const AUTH_TAG_LENGTH = 16

/**
 * Get KMS client (only server-side)
 */
function getKMSClient(): KMSClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('KMS operations must be performed server-side')
  }

  // Check if we're in local mock mode
  if (process.env.LOCAL_MOCK_KMS === 'true') {
    return null
  }

  // Validate required environment variables
  if (!process.env.AWS_KMS_KEY_ID) {
    throw new Error('AWS_KMS_KEY_ID environment variable is required')
  }

  const region = process.env.KMS_REGION || 'us-east-1'

  const client = new KMSClient({
    region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    },
  })

  return client
}

/**
 * Encrypt data using KMS envelope encryption
 * 1. Generate a data key from KMS
 * 2. Use the plaintext data key to encrypt the data with AES-GCM
 * 3. Return encrypted data + KMS-encrypted data key
 */
export async function encryptData(plaintext: string): Promise<EncryptedData> {
  const kmsClient = getKMSClient()

  // Mock mode for local development
  if (process.env.LOCAL_MOCK_KMS === 'true') {
    return mockEncrypt(plaintext)
  }

  if (!kmsClient) {
    throw new Error('KMS client not initialized')
  }

  // Generate data key from KMS
  const generateKeyInput: GenerateDataKeyCommandInput = {
    KeyId: process.env.AWS_KMS_KEY_ID!,
    KeySpec: 'AES_256',
  }

  const generateCommand = new GenerateDataKeyCommand(generateKeyInput)
  const generateResponse = await kmsClient.send(generateCommand)

  if (!generateResponse.Plaintext || !generateResponse.CiphertextBlob) {
    throw new Error('Failed to generate data key from KMS')
  }

  const plaintextKey = generateResponse.Plaintext
  const encryptedDataKey = Buffer.from(generateResponse.CiphertextBlob).toString('base64')

  // Encrypt the data using AES-GCM
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, plaintextKey, iv)

  let encrypted = cipher.update(plaintext, 'utf8', 'binary')
  encrypted += cipher.final('binary')

  const authTag = cipher.getAuthTag()

  // Combine IV + encrypted data + auth tag
  const combined = Buffer.concat([
    iv,
    Buffer.from(encrypted, 'binary'),
    authTag,
  ])

  // Zero out the plaintext key in memory
  plaintextKey.fill(0)

  return {
    ciphertextBlob: combined.toString('base64'),
    encryptedDataKey,
    kmsKeyId: process.env.AWS_KMS_KEY_ID!,
  }
}

/**
 * Decrypt data using KMS envelope encryption
 * 1. Decrypt the encrypted data key using KMS
 * 2. Use the plaintext data key to decrypt the data with AES-GCM
 * 3. Return plaintext data (in memory only, never logged)
 */
export async function decryptData(encrypted: EncryptedData): Promise<string> {
  const kmsClient = getKMSClient()

  // Mock mode for local development
  if (process.env.LOCAL_MOCK_KMS === 'true') {
    return mockDecrypt(encrypted)
  }

  if (!kmsClient) {
    throw new Error('KMS client not initialized')
  }

  // Decrypt the data key using KMS
  const decryptInput: DecryptCommandInput = {
    CiphertextBlob: Buffer.from(encrypted.encryptedDataKey, 'base64'),
  }

  const decryptCommand = new DecryptCommand(decryptInput)
  const decryptResponse = await kmsClient.send(decryptCommand)

  if (!decryptResponse.Plaintext) {
    throw new Error('Failed to decrypt data key from KMS')
  }

  const plaintextKey = decryptResponse.Plaintext

  // Decrypt the data using AES-GCM
  const combined = Buffer.from(encrypted.ciphertextBlob, 'base64')

  const iv = combined.subarray(0, IV_LENGTH)
  const authTag = combined.subarray(-AUTH_TAG_LENGTH)
  const ciphertext = combined.subarray(IV_LENGTH, -AUTH_TAG_LENGTH)

  const decipher = crypto.createDecipheriv(ALGORITHM, plaintextKey, iv)
  decipher.setAuthTag(authTag)

  let decrypted = decipher.update(ciphertext)
  decrypted = Buffer.concat([decrypted, decipher.final()])

  // Zero out the plaintext key in memory
  plaintextKey.fill(0)

  return decrypted.toString('utf8')
}

/**
 * Mock encryption for local development (not secure!)
 * DO NOT USE IN PRODUCTION
 */
function mockEncrypt(plaintext: string): EncryptedData {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Mock KMS should not be used in production')
  }

  // Generate a random key
  const key = crypto.randomBytes(32)
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

  let encrypted = cipher.update(plaintext, 'utf8', 'binary')
  encrypted += cipher.final('binary')
  const authTag = cipher.getAuthTag()

  const combined = Buffer.concat([
    iv,
    Buffer.from(encrypted, 'binary'),
    authTag,
  ])

  // Encrypt the mock data key with itself (just for testing)
  const keyCipher = crypto.createCipheriv(ALGORITHM, key, iv)
  let encryptedKey = keyCipher.update(key)
  encryptedKey = Buffer.concat([encryptedKey, keyCipher.final()])
  const keyAuthTag = keyCipher.getAuthTag()

  const encryptedDataKey = Buffer.concat([
    iv,
    encryptedKey,
    keyAuthTag,
  ])

  return {
    ciphertextBlob: combined.toString('base64'),
    encryptedDataKey: encryptedDataKey.toString('base64'),
    kmsKeyId: 'mock-kms-key-id',
  }
}

/**
 * Mock decryption for local development (not secure!)
 * DO NOT USE IN PRODUCTION
 */
function mockDecrypt(encrypted: EncryptedData): string {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Mock KMS should not be used in production')
  }

  // In mock mode, we just use a fixed key for simplicity
  // THIS IS NOT SECURE - ONLY FOR LOCAL DEV
  const mockKey = Buffer.from(process.env.MOCK_ENCRYPTION_KEY || '01234567890123456789012345678901', 'utf8').slice(0, 32)

  const combined = Buffer.from(encrypted.ciphertextBlob, 'base64')
  const iv = combined.subarray(0, IV_LENGTH)
  const authTag = combined.subarray(-AUTH_TAG_LENGTH)
  const ciphertext = combined.subarray(IV_LENGTH, -AUTH_TAG_LENGTH)

  const decipher = crypto.createDecipheriv(ALGORITHM, mockKey, iv)
  decipher.setAuthTag(authTag)

  let decrypted = decipher.update(ciphertext)
  decrypted = Buffer.concat([decrypted, decipher.final()])

  return decrypted.toString('utf8')
}

/**
 * Validate KMS configuration
 */
export function validateKMSConfig(): boolean {
  if (process.env.LOCAL_MOCK_KMS === 'true') {
    console.warn('Using MOCK KMS mode - NOT SECURE for production!')
    return true
  }

  return !!(
    process.env.AWS_KMS_KEY_ID &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY
  )
}
