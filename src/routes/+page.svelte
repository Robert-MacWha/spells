<script lang="ts">
	import Card from '$lib/components/card.svelte';
	import cardsData from '$lib/cards.json';
	import { mainnet, sepolia, base } from 'viem/chains';
	import type { Chain as ViemChain } from 'viem/chains';
	import type { Chain as OnboardChain } from '@web3-onboard/common';
	import Onboard, { type WalletState, type OnboardAPI } from '@web3-onboard/core'
	import injectedModule from '@web3-onboard/injected-wallets'
	import { createWalletClient, custom, type Hex } from 'viem';

	interface UserAction {
		to: string;
		value: string;
		data: string;
	}

	const VIEM_CHAINS: Record<string, ViemChain> = {
		'0x1': mainnet,
		'0xaa36a7': sepolia,
		'0x2105': base,
	};

	let wallet = $state<WalletState | null>(null);
	let onboard: OnboardAPI | null = null;

	function viemChainToOnboardChain(id: string, chain: ViemChain): OnboardChain {
		return {
			id,
			rpcUrl: chain.rpcUrls.default.http[0],
			label: chain.name,
			token: chain.nativeCurrency.symbol,
		};
	}

	function getOnboardChains(): OnboardChain[] {
		return Object.entries(VIEM_CHAINS).map(([id, chain]) =>
			viemChainToOnboardChain(id, chain)
		);
	}

	function initOnboard() {
		if (!onboard) {
			const injected = injectedModule();
			onboard = Onboard({
				wallets: [injected],
				chains: getOnboardChains(),
			});
		}
		return onboard;
	}

	async function handleConnectWallet() {
		const onboardInstance = initOnboard();
		const wallets = await onboardInstance.connectWallet();
		if (wallets.length > 0) {
			wallet = wallets[0];
		}
	}

	async function handleCastSpell(userActions: UserAction[]) {
		if (!wallet) {
			alert('Please connect your wallet first');
			return;
		}

		try {
			const provider = wallet.provider;
			const chainId = parseInt(wallet.chains[0].id, 16);
			const chain = Object.values(VIEM_CHAINS).find(c => c.id === chainId);

			if (!chain) {
				throw new Error('Unsupported chain');
			}

			const walletClient = createWalletClient({
				chain,
				transport: custom(provider),
			});

			// Send batch transactions
			for (const action of userActions) {
				const hash = await walletClient.sendTransaction({
					account: wallet.accounts[0].address as Hex,
					to: action.to as Hex,
					value: BigInt(action.value),
					data: action.data as Hex,
				});

				console.log('Transaction sent:', hash);
			}

			alert(`Cast spell with ${userActions.length} transaction(s)!`);
		} catch (error) {
			console.error('Failed to cast spell:', error);
			alert('Failed to cast spell: ' + (error as Error).message);
		}
	}
</script>

<h1>Welcome to SvelteKit</h1>
<p>Visit <a href="https://svelte.dev/docs/kit">svelte.dev/docs/kit</a> to read the documentation</p>

{#if wallet}
	<p>Connected: {wallet.accounts[0].address}</p>
{:else}
	<button onclick={handleConnectWallet}>Connect Wallet</button>
{/if}

<div class="cards-container">
	{#each cardsData as card}
		<Card
			name={card.name}
			description={card.description}
			imageUrl={card.imageUrl}
			userActions={card.userActions}
			onCastSpell={handleCastSpell}
		/>
	{/each}
</div>

<style>
	.cards-container {
		display: grid;
		gap: 1rem;
		margin-top: 2rem;
	}
</style>
