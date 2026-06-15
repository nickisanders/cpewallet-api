import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { Web3Configuration } from 'src/config/interfaces/config.interface';

/**
 * Certificate data structure matching the Solidity contract
 */
export interface CertificateData {
  sponsorName: string;
  participantName: string;
  courseTitle: string;
  dateCompleted: bigint;
  location: string;
  deliveryMethod: string;
  cpeCredit: bigint;
  fieldOfStudy: string;
  sponsorID: string;
  stateRegistrationNumber: string;
}

/**
 * Certificate with metadata from tokenURI
 */
export interface CertificateWithMetadata extends CertificateData {
  tokenURI?: string;
  metadata?: any;
}

@Injectable()
export class Web3Service {
  private provider: ethers.JsonRpcProvider;
  private wallet?: ethers.Wallet;
  private externalSigner?: ethers.Signer;
  private contractAddress: string;

  /**
   * @param configService - NestJS config service
   * @param rpcUrl - Ethereum RPC endpoint URL
   * @param privateKey - Optional private key for direct wallet control (development/testing)
   * @param externalSigner - Optional external signer (e.g., Privy signer for production)
   */
  constructor(
    private configService: ConfigService,
    rpcUrl: string,
    privateKey?: string,
    externalSigner?: ethers.Signer,
  ) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    const web3Config = this.configService.get<Web3Configuration>('web3');
    if (!web3Config?.contractAddress) {
      throw new Error('CONTRACT_ADDRESS environment variable is not set');
    }
    this.contractAddress = web3Config.contractAddress;

    if (externalSigner) {
      this.externalSigner = externalSigner;
    } else if (privateKey) {
      this.wallet = new ethers.Wallet(privateKey, this.provider);
    }
  }

  /**
   * Get the signer to use for transactions
   * Prioritizes external signer (Privy) over direct wallet
   */
  private getSigner(): ethers.Signer {
    if (this.externalSigner) {
      return this.externalSigner;
    }
    if (this.wallet) {
      return this.wallet;
    }
    throw new Error(
      'No signer available. Provide either a privateKey or externalSigner.',
    );
  }

  /**
   * Mint a new certificate NFT by calling the deployed CPECertificate contract's mintCertificate function.
   *
   * Requirements:
   * - The RPCClient must have been constructed with a privateKey so a signer (wallet) is available.
   *
   * Parameters correspond to the Solidity contract:
   * function mintCertificate(
   *   address to,
   *   string memory tokenURI,
   *   string memory sponsorName,
   *   string memory participantName,
   *   string memory courseTitle,
   *   uint256 dateCompleted,
   *   string memory location,
   *   string memory deliveryMethod,
   *   uint256 cpeCredit,
   *   string memory fieldOfStudy,
   *   string memory sponsorID,
   *   string memory stateRegistrationNumber
   * ) public onlyOwner
   *
   * Returns the transaction receipt after the transaction is mined.
   */
  async mintCertificate(
    to: string,
    tokenURI: string,
    sponsorName: string,
    participantName: string,
    courseTitle: string,
    dateCompleted: bigint,
    location: string,
    deliveryMethod: string,
    cpeCredit: bigint,
    fieldOfStudy: string,
    sponsorID: string,
    stateRegistrationNumber: string,
  ): Promise<ethers.TransactionReceipt> {
    const signer = this.getSigner();

    // Minimal ABI for the mintCertificate function
    const abi = [
      'function mintCertificate(address to, string tokenURI, tuple(string sponsorName, string participantName, string courseTitle, uint256 dateCompleted, string location, string deliveryMethod, uint256 cpeCredit, string fieldOfStudy, string sponsorID, string stateRegistrationNumber) certData) public',
    ];

    const contract = new ethers.Contract(this.contractAddress, abi, signer);

    // Narrow the contract type so TypeScript knows mintCertificate exists after our runtime check
    type MintFn = (
      to: string,
      tokenURI: string,
      certData: CertificateData,
    ) => Promise<ethers.TransactionResponse>;

    const typedContract = contract as unknown as { mintCertificate?: MintFn };

    if (typeof typedContract.mintCertificate !== 'function') {
      throw new Error(
        'mintCertificate function not found on contract. Check the contract address and ABI match the deployed contract.',
      );
    }

    // Ensure numeric args are BigInt if needed
    const dateCompletedBI =
      typeof dateCompleted === 'bigint' ? dateCompleted : BigInt(dateCompleted);
    const cpeCreditBI =
      typeof cpeCredit === 'bigint' ? cpeCredit : BigInt(cpeCredit);

    // Now safe to call; TS knows mintCertificate exists on typedContract
    const txResponse = await typedContract.mintCertificate(to, tokenURI, {
      sponsorName,
      participantName,
      courseTitle,
      dateCompleted: dateCompletedBI,
      location,
      deliveryMethod,
      cpeCredit: cpeCreditBI,
      fieldOfStudy,
      sponsorID,
      stateRegistrationNumber,
    });

    const receipt = await txResponse.wait();
    return receipt as ethers.TransactionReceipt;
  }

  /**
   * Get the address of the configured signer/wallet
   */
  async getSignerAddress(): Promise<string | undefined> {
    if (this.externalSigner) {
      return await this.externalSigner.getAddress();
    }
    return this.wallet?.address;
  }

  /**
   * Get all CPE certificate NFTs owned by a specific address.
   *
   * Calls the contract's getAllNFTsByOwner function which returns an array of CertificateData structs.
   *
   * @param contractAddress - The deployed CPECertificate contract address
   * @param ownerAddress - The wallet address to query certificates for
   * @returns Array of certificate data owned by the address
   */
  async getAllCertificatesByOwner(
    contractAddress: string,
    ownerAddress: string,
  ): Promise<CertificateData[]> {
    // Minimal ABI for the getAllNFTsByOwner function
    const abi = [
      'function getAllNFTsByOwner(address owner) public view returns (tuple(string sponsorName, string participantName, string courseTitle, uint256 dateCompleted, string location, string deliveryMethod, uint256 cpeCredit, string fieldOfStudy, string sponsorID, string stateRegistrationNumber)[])',
    ];

    // Use provider for read-only operations (no signer needed)
    const contract = new ethers.Contract(contractAddress, abi, this.provider);

    // Narrow the contract type so TypeScript knows getAllNFTsByOwner exists after our runtime check
    type GetAllNFTsFn = (owner: string) => Promise<any[]>;

    const typedContract = contract as unknown as {
      getAllNFTsByOwner?: GetAllNFTsFn;
    };

    if (typeof typedContract.getAllNFTsByOwner !== 'function') {
      throw new Error(
        'getAllNFTsByOwner function not found on contract. Check the contract address and ABI match the deployed contract.',
      );
    }

    // Call the contract function
    const rawCertificates = await typedContract.getAllNFTsByOwner(ownerAddress);

    // Map the raw tuple array to typed CertificateData objects
    const certificates: CertificateData[] = rawCertificates.map((cert: any) => {
      const [
        sponsorName,
        participantName,
        courseTitle,
        dateCompleted,
        location,
        deliveryMethod,
        cpeCredit,
        fieldOfStudy,
        sponsorID,
        stateRegistrationNumber,
      ] = cert;
      return {
        sponsorName: sponsorName as string,
        participantName: participantName as string,
        courseTitle: courseTitle as string,
        dateCompleted: BigInt(dateCompleted),
        location: location as string,
        deliveryMethod: deliveryMethod as string,
        cpeCredit: BigInt(cpeCredit),
        fieldOfStudy: fieldOfStudy as string,
        sponsorID: sponsorID as string,
        stateRegistrationNumber: stateRegistrationNumber as string,
      };
    });

    return certificates;
  }

  /**
   * Get all CPE certificate NFTs owned by a specific address WITH their metadata from tokenURIs.
   *
   * This fetches both the on-chain certificate data and the off-chain metadata (JSON).
   *
   * @param contractAddress - The deployed CPECertificate contract address
   * @param ownerAddress - The wallet address to query certificates for
   * @param fetchMetadata - Whether to fetch the JSON metadata from tokenURIs (default: true)
   * @returns Array of certificates with optional metadata
   */
  async getAllCertificatesWithMetadata(
    contractAddress: string,
    ownerAddress: string,
    fetchMetadata: boolean = true,
  ): Promise<CertificateWithMetadata[]> {
    // First get base certificate data
    const certificates = await this.getAllCertificatesByOwner(
      contractAddress,
      ownerAddress,
    );

    // If not fetching metadata, return early
    if (!fetchMetadata) {
      return certificates;
    }

    // ABI for additional functions needed to get tokenURIs
    const abi = [
      'function tokenOfOwnerByIndex(address owner, uint256 index) public view returns (uint256)',
      'function tokenURI(uint256 tokenId) public view returns (string)',
    ];

    const contract = new ethers.Contract(contractAddress, abi, this.provider);

    // Narrow the contract type
    type TokenOfOwnerByIndexFn = (
      owner: string,
      index: bigint,
    ) => Promise<bigint>;
    type TokenURIFn = (tokenId: bigint) => Promise<string>;

    const typedContract = contract as unknown as {
      tokenOfOwnerByIndex?: TokenOfOwnerByIndexFn;
      tokenURI?: TokenURIFn;
    };

    if (typeof typedContract.tokenOfOwnerByIndex !== 'function') {
      throw new Error(
        'tokenOfOwnerByIndex function not found on contract. Check the contract address and ABI match the deployed contract.',
      );
    }

    if (typeof typedContract.tokenURI !== 'function') {
      throw new Error(
        'tokenURI function not found on contract. Check the contract address and ABI match the deployed contract.',
      );
    }

    // Fetch metadata for each certificate
    const certificatesWithMetadata: CertificateWithMetadata[] =
      await Promise.all(
        certificates.map(async (cert, index) => {
          try {
            // Get token ID for this index
            const tokenId = await typedContract.tokenOfOwnerByIndex!(
              ownerAddress,
              BigInt(index),
            );

            // Get tokenURI
            const uri = await typedContract.tokenURI!(tokenId);

            // Fetch metadata from URI
            try {
              const response = await fetch(uri);
              const metadata = await response.json();
              return { ...cert, tokenURI: uri, metadata };
            } catch (fetchError) {
              console.warn(`Failed to fetch metadata from ${uri}:`, fetchError);
              return { ...cert, tokenURI: uri };
            }
          } catch (error) {
            console.warn(
              `Failed to get tokenURI for certificate at index ${index}:`,
              error,
            );
            return cert;
          }
        }),
      );

    return certificatesWithMetadata;
  }
}
