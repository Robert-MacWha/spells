import { type Address, type Hex, decodeFunctionData, formatEther } from 'viem';

interface DecodedTransaction {
	to: string;
	value: string;
	ethValue: string;
	functionName?: string;
	args?: readonly unknown[];
	isPlainTransfer: boolean;
	error?: string;
}

export async function decodeTransaction(
	to: Address,
	value: string,
	data: Hex,
	apiKey?: string,
	chainId: number = 1
): Promise<DecodedTransaction> {
	const ethValue = value !== '0' ? formatEther(BigInt(value)) : '0';

	// If no data or just "0x", it's a plain ETH transfer
	if (!data || data === '0x') {
		return {
			to,
			value,
			ethValue,
			isPlainTransfer: true
		};
	}

	try {
		// Fetch the contract ABI from Etherscan v2 API
		let abi;
		if (apiKey) {
			const etherscanUrl = `https://api.etherscan.io/v2/api?chainid=${chainId}&module=contract&action=getabi&address=${to}&apikey=${apiKey}`;
			console.log('Fetching ABI from Etherscan:', etherscanUrl);
			const response = await fetch(etherscanUrl);
			const result = await response.json();

			if (result.status === '1' && result.result) {
				abi = JSON.parse(result.result);
			} else {
				console.warn('Etherscan API error:', result.message);
			}
		}

		if (abi) {
			const decoded = decodeFunctionData({
				abi,
				data
			});

			return {
				to,
				value,
				ethValue,
				functionName: decoded.functionName,
				args: decoded.args,
				isPlainTransfer: false
			};
		} else {
			return {
				to,
				value,
				ethValue,
				isPlainTransfer: false,
				error: 'Unable to decode function (ABI not available)'
			};
		}
	} catch (error) {
		console.error('Error decoding transaction:', error);
		return {
			to,
			value,
			ethValue,
			isPlainTransfer: false,
			error: 'Failed to decode transaction data'
		};
	}
}

export function formatAddress(address: string): string {
	if (address.length < 10) return address;
	return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatArgument(arg: unknown): string {
	if (typeof arg === 'bigint') {
		// Try to format as ether if it's a large number, otherwise just show the number
		if (arg > BigInt(1e15)) {
			return `${formatEther(arg)} ETH (${arg.toString()})`;
		}
		return arg.toString();
	}
	if (typeof arg === 'string') {
		// If it looks like an address, format it
		if (arg.startsWith('0x') && arg.length === 42) {
			return formatAddress(arg);
		}
		return arg;
	}
	if (Array.isArray(arg)) {
		return `[${arg.map(formatArgument).join(', ')}]`;
	}
	return String(arg);
}
