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
});
