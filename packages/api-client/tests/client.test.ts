import { describe, it, expect, beforeEach } from 'vitest';
import { OdiaMartApiClient } from '../src/index';

describe('@odiamart/api-client', () => {
  let client: OdiaMartApiClient;

  beforeEach(() => {
    client = new OdiaMartApiClient('http://localhost:8000/api/v1');
  });

  it('stores and retrieves token correctly', () => {
    expect(client.getToken()).toBeNull();
    client.setToken('test-sanctum-token');
    expect(client.getToken()).toBe('test-sanctum-token');
    client.setToken(null);
    expect(client.getToken()).toBeNull();
  });

  it('stores and scopes store id for tenant isolation', () => {
    client.setStoreId('store-uuid-1234');
    expect((client as any).storeId).toBe('store-uuid-1234');
    client.setStoreId(null);
    expect((client as any).storeId).toBeNull();
  });

  it('exposes full supermarket management endpoints', () => {
    expect(typeof client.store.register).toBe('function');
    expect(typeof client.store.getProfile).toBe('function');
    expect(typeof client.store.getBranches).toBe('function');
    expect(typeof client.store.createBranch).toBe('function');
    expect(typeof client.store.getDocuments).toBe('function');
    expect(typeof client.store.uploadDocument).toBe('function');
    expect(typeof client.store.getStaff).toBe('function');
    expect(typeof client.store.addStaff).toBe('function');

    expect(typeof client.admin.getStores).toBe('function');
    expect(typeof client.admin.getStore).toBe('function');
    expect(typeof client.admin.approveStore).toBe('function');
    expect(typeof client.admin.rejectStore).toBe('function');
    expect(typeof client.admin.suspendStore).toBe('function');
    expect(typeof client.admin.reactivateStore).toBe('function');
    expect(typeof client.admin.verifyStoreDocument).toBe('function');
  });
});
