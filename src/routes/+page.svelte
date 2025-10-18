<script lang="ts">
	import Card from '$lib/components/card.svelte';
	import cardsData from '$lib/cards.json';
	import { mainnet, sepolia, base } from 'viem/chains';
	import type { Chain as ViemChain } from 'viem/chains';
	import type { Chain as OnboardChain } from '@web3-onboard/common';
	import Onboard, { type WalletState, type OnboardAPI } from '@web3-onboard/core'
	import injectedModule from '@web3-onboard/injected-wallets'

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
</script>

<h1>Spells</h1>
<p>Perform pre-programed crypto actions with a single click.  Like magic!</p>

{#if wallet}
	<p>Connected: {wallet.accounts[0].address}</p>
{:else}
	<button onclick={handleConnectWallet}>Connect Wallet</button>
{/if}

<div class="cards-container d-flex">
	{#each cardsData as card}
		<Card
			name={card.name}
			description={card.description}
			imageUrl={card.imageUrl}
			chainId={card.chainId}
			userActions={card.userActions}
			wallet={wallet}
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
