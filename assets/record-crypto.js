"use strict";

// The private key stays in the administrator's browser. QR links carry only the public modulus.
const RecordCrypto = (() => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const rsa = { name: "RSA-OAEP", hash: "SHA-256" };
  const keyPattern = /^[A-Za-z0-9_-]{342}$/;
  const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const decode = value => Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    character => character.charCodeAt(0)
  );

  function available() {
    return Boolean(globalThis.crypto?.subtle);
  }

  async function publicKey(modulus) {
    if (!keyPattern.test(modulus)) throw new Error("QR pendaftaran tidak valid.");
    return crypto.subtle.importKey("jwk", {
      kty: "RSA", n: modulus, e: "AQAB", alg: "RSA-OAEP-256", ext: true,
    }, rsa, false, ["encrypt"]);
  }

  async function encrypt(value, key) {
    const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, encoder.encode(JSON.stringify(value)));
    const raw = await crypto.subtle.exportKey("raw", aes);
    const wrapped = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, raw);
    return [encode(wrapped), encode(iv), encode(data)].join(".");
  }

  async function decrypt(envelope, key) {
    const parts = envelope.split(".");
    if (parts.length !== 3) throw new Error("Kode tidak lengkap.");
    const [wrapped, iv, data] = parts.map(decode);
    const raw = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, key, wrapped);
    const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const opened = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aes, data);
    return JSON.parse(decoder.decode(opened));
  }

  async function passwordKey(password, salt) {
    const input = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({
      name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000,
    }, input, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }

  async function createVault(password) {
    const pair = await crypto.subtle.generateKey({
      ...rsa, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]),
    }, true, ["encrypt", "decrypt"]);
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await passwordKey(password, salt);
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(jwk)));
    return {
      vault: { version: 1, modulus: jwk.n, salt: encode(salt), iv: encode(iv), cipher: encode(cipher) },
      privateKey: pair.privateKey,
    };
  }

  async function openVault(vault, password) {
    if (vault?.version !== 1 || !keyPattern.test(vault.modulus)) throw new Error("Cadangan admin tidak valid.");
    const salt = decode(vault.salt);
    const iv = decode(vault.iv);
    if (salt.length !== 16 || iv.length !== 12) throw new Error("Cadangan admin tidak valid.");
    const key = await passwordKey(password, salt);
    const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, decode(vault.cipher));
    const jwk = JSON.parse(decoder.decode(data));
    if (jwk.n !== vault.modulus) throw new Error("Cadangan admin tidak valid.");
    return crypto.subtle.importKey("jwk", jwk, rsa, false, ["decrypt"]);
  }

  return { available, keyPattern, publicKey, encrypt, decrypt, createVault, openVault };
})();
