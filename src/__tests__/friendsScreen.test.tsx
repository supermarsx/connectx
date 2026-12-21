import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FriendsScreen } from '../components/FriendsScreen.tsx';

const api = vi.hoisted(() => ({
  getFriends: vi.fn(),
  getPendingRequests: vi.fn(),
  acceptFriendRequest: vi.fn(),
}));
vi.mock('../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api.ts')>();
  return { ...actual, api: { ...actual.api, ...api } };
});
afterEach(() => vi.resetAllMocks());

describe('Friends tab requests', () => {
  it('ignores a stale list after a tab switch and loads friends again on return', async () => {
    let resolveOld!: (value: { friends: unknown[] }) => void;
    api.getFriends.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve; }))
      .mockResolvedValueOnce({ friends: [{ userId: 'fresh', username: 'Current friend', rating: 1200, isOnline: true }] });
    api.getPendingRequests.mockResolvedValue({ requests: [] });
    render(<FriendsScreen />);
    expect(screen.getByText('Loading...')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pending' }));
    expect(await screen.findByText('No pending requests')).toBeTruthy();
    await act(async () => { resolveOld({ friends: [{ userId: 'old', username: 'Stale friend' }] }); });
    expect(screen.queryByText('Stale friend')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Friends' }));
    expect(await screen.findByText('Current friend')).toBeTruthy();
    expect(api.getFriends).toHaveBeenCalledTimes(2);
  });

  it('removes an accepted request from the visible list', async () => {
    api.getFriends.mockResolvedValue({ friends: [] });
    api.getPendingRequests.mockResolvedValue({ requests: [{ userId: 'request', username: 'Synthetic friend', createdAt: '' }] });
    api.acceptFriendRequest.mockResolvedValue(undefined);
    render(<FriendsScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Pending' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByText('No pending requests')).toBeTruthy();
    expect(api.acceptFriendRequest).toHaveBeenCalledWith('request');
  });
});
