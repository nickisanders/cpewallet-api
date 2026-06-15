import { Web3Service, CertificateData } from './web3.service';
import { ethers } from 'ethers';
import { ConfigService } from '@nestjs/config';

// Mock ethers module
jest.mock('ethers');

describe('Web3Service', () => {
  let service: Web3Service;
  let mockProvider: any;
  let mockWallet: any;
  let mockSigner: any;
  let mockContract: any;
  let mockConfigService: any;

  const TEST_RPC_URL = 'https://test-rpc.example.com';
  const TEST_PRIVATE_KEY = '0x1234567890123456789012345678901234567890123456789012345678901234';
  const TEST_CONTRACT_ADDRESS = '0xContractAddress123';
  const TEST_WALLET_ADDRESS = '0xWalletAddress123';
  const TEST_OWNER_ADDRESS = '0xOwnerAddress123';

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock config service
    mockConfigService = {
      get: jest.fn().mockReturnValue({
        contractAddress: TEST_CONTRACT_ADDRESS,
        rpcUrl: TEST_RPC_URL,
      }),
    };

    // Setup mock provider
    mockProvider = {
      getNetwork: jest.fn().mockResolvedValue({ chainId: 1 }),
    };

    // Setup mock wallet
    mockWallet = {
      address: TEST_WALLET_ADDRESS,
      getAddress: jest.fn().mockResolvedValue(TEST_WALLET_ADDRESS),
    };

    // Setup mock contract
    mockContract = {
      mintCertificate: jest.fn(),
      getAllNFTsByOwner: jest.fn(),
      tokenOfOwnerByIndex: jest.fn(),
      tokenURI: jest.fn(),
    };

    // Mock ethers constructors
    (ethers.JsonRpcProvider as jest.MockedClass<typeof ethers.JsonRpcProvider>).mockImplementation(
      () => mockProvider as any
    );
    (ethers.Wallet as jest.MockedClass<typeof ethers.Wallet>).mockImplementation(
      () => mockWallet as any
    );
    (ethers.Contract as jest.MockedClass<typeof ethers.Contract>).mockImplementation(
      () => mockContract as any
    );
  });

  describe('Constructor', () => {
    it('should create service with RPC URL only', () => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL);
      expect(ethers.JsonRpcProvider).toHaveBeenCalledWith(TEST_RPC_URL);
      expect(mockConfigService.get).toHaveBeenCalledWith('web3');
      expect(service).toBeDefined();
    });

    it('should create service with private key', () => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL, TEST_PRIVATE_KEY);
      expect(ethers.JsonRpcProvider).toHaveBeenCalledWith(TEST_RPC_URL);
      expect(ethers.Wallet).toHaveBeenCalledWith(TEST_PRIVATE_KEY, mockProvider);
      expect(service).toBeDefined();
    });

    it('should create service with external signer', () => {
      mockSigner = {
        getAddress: jest.fn().mockResolvedValue(TEST_WALLET_ADDRESS),
      };
      service = new Web3Service(mockConfigService, TEST_RPC_URL, undefined, mockSigner);
      expect(ethers.JsonRpcProvider).toHaveBeenCalledWith(TEST_RPC_URL);
      expect(service).toBeDefined();
    });

    it('should throw error when CONTRACT_ADDRESS is not set', () => {
      mockConfigService.get.mockReturnValue({
        contractAddress: undefined,
        rpcUrl: TEST_RPC_URL,
      });

      expect(() => new Web3Service(mockConfigService, TEST_RPC_URL)).toThrow(
        'CONTRACT_ADDRESS environment variable is not set'
      );
    });
  });

  describe('getSignerAddress', () => {
    it('should return wallet address when using private key', async () => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL, TEST_PRIVATE_KEY);
      const address = await service.getSignerAddress();
      expect(address).toBe(TEST_WALLET_ADDRESS);
    });

    it('should return external signer address when using external signer', async () => {
      mockSigner = {
        getAddress: jest.fn().mockResolvedValue('0xExternalSignerAddress'),
      };
      service = new Web3Service(mockConfigService, TEST_RPC_URL, undefined, mockSigner);
      const address = await service.getSignerAddress();
      expect(address).toBe('0xExternalSignerAddress');
      expect(mockSigner.getAddress).toHaveBeenCalled();
    });

    it('should return undefined when no signer is configured', async () => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL);
      const address = await service.getSignerAddress();
      expect(address).toBeUndefined();
    });
  });

  describe('mintCertificate', () => {
    const mockReceipt = {
      transactionHash: '0xTransactionHash',
      blockNumber: 12345,
      status: 1,
    };

    const mockTxResponse = {
      wait: jest.fn().mockResolvedValue(mockReceipt),
      hash: '0xTransactionHash',
    };

    beforeEach(() => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL, TEST_PRIVATE_KEY);
      mockContract.mintCertificate.mockResolvedValue(mockTxResponse);
    });

    it('should mint a certificate successfully', async () => {
      const receipt = await service.mintCertificate(
        TEST_OWNER_ADDRESS,
        'https://example.com/token/1',
        'CPE Institute',
        'John Doe',
        'Web3 Development',
        BigInt(1704067200),
        'Online',
        'Webinar',
        BigInt(10),
        'Technology',
        'SPONSOR-001',
        'REG-123'
      );

      expect(ethers.Contract).toHaveBeenCalledWith(
        TEST_CONTRACT_ADDRESS,
        expect.any(Array),
        mockWallet
      );
      expect(mockContract.mintCertificate).toHaveBeenCalledWith(
        TEST_OWNER_ADDRESS,
        'https://example.com/token/1',
        {
          sponsorName: 'CPE Institute',
          participantName: 'John Doe',
          courseTitle: 'Web3 Development',
          dateCompleted: BigInt(1704067200),
          location: 'Online',
          deliveryMethod: 'Webinar',
          cpeCredit: BigInt(10),
          fieldOfStudy: 'Technology',
          sponsorID: 'SPONSOR-001',
          stateRegistrationNumber: 'REG-123',
        }
      );
      expect(receipt).toEqual(mockReceipt);
    });

    it('should throw error when no signer is available', async () => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL);

      await expect(
        service.mintCertificate(
          TEST_OWNER_ADDRESS,
          'https://example.com/token/1',
          'Test Issuer',
          'Test User',
          'Test Course',
          BigInt(1704067200),
          'Online',
          'Self-Study',
          BigInt(5),
          'Technology',
          'SPONSOR-003',
          'REG-789'
        )
      ).rejects.toThrow('No signer available. Provide either a privateKey or externalSigner.');
    });

    it('should throw error when mintCertificate function is not found', async () => {
      mockContract.mintCertificate = undefined;

      await expect(
        service.mintCertificate(
          TEST_OWNER_ADDRESS,
          'https://example.com/token/1',
          'Test Issuer',
          'Test User',
          'Test Course',
          BigInt(1704067200),
          'Online',
          'Self-Study',
          BigInt(5),
          'Technology',
          'SPONSOR-004',
          'REG-000'
        )
      ).rejects.toThrow(
        'mintCertificate function not found on contract. Check the contract address and ABI match the deployed contract.'
      );
    });

    it('should use external signer when provided', async () => {
      mockSigner = {
        getAddress: jest.fn().mockResolvedValue('0xExternalSignerAddress'),
      };
      service = new Web3Service(mockConfigService, TEST_RPC_URL, undefined, mockSigner);

      await service.mintCertificate(
        TEST_OWNER_ADDRESS,
        'https://example.com/token/1',
        'External Issuer',
        'External User',
        'External Course',
        BigInt(1704067200),
        'Hybrid',
        'Workshop',
        BigInt(15),
        'Business',
        'SPONSOR-005',
        'REG-111'
      );

      expect(ethers.Contract).toHaveBeenCalledWith(
        TEST_CONTRACT_ADDRESS,
        expect.any(Array),
        mockSigner
      );
    });
  });

  describe('getAllCertificatesByOwner', () => {
    const mockCertificatesRaw = [
      [
        'Blockchain Academy',
        'Alice Johnson',
        'Advanced Solidity',
        BigInt(1704153600),
        'San Francisco',
        'In-Person',
        BigInt(15),
        'Technology',
        'SPONSOR-101',
        'REG-AAA'
      ],
      [
        'Security Institute',
        'Bob Wilson',
        'Smart Contract Security',
        BigInt(1704326400),
        'New York',
        'Online',
        BigInt(20),
        'Security',
        'SPONSOR-102',
        'REG-BBB'
      ]
    ];

    beforeEach(() => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL, TEST_PRIVATE_KEY);
      mockContract.getAllNFTsByOwner.mockResolvedValue(mockCertificatesRaw);
    });

    it('should retrieve all certificates for an owner', async () => {
      const certificates = await service.getAllCertificatesByOwner(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS
      );

      expect(ethers.Contract).toHaveBeenCalledWith(
        TEST_CONTRACT_ADDRESS,
        expect.any(Array),
        mockProvider
      );
      expect(mockContract.getAllNFTsByOwner).toHaveBeenCalledWith(TEST_OWNER_ADDRESS);
      expect(certificates).toHaveLength(2);

      expect(certificates[0]).toEqual({
        sponsorName: 'Blockchain Academy',
        participantName: 'Alice Johnson',
        courseTitle: 'Advanced Solidity',
        dateCompleted: BigInt(1704153600),
        location: 'San Francisco',
        deliveryMethod: 'In-Person',
        cpeCredit: BigInt(15),
        fieldOfStudy: 'Technology',
        sponsorID: 'SPONSOR-101',
        stateRegistrationNumber: 'REG-AAA'
      });

      expect(certificates[1]).toEqual({
        sponsorName: 'Security Institute',
        participantName: 'Bob Wilson',
        courseTitle: 'Smart Contract Security',
        dateCompleted: BigInt(1704326400),
        location: 'New York',
        deliveryMethod: 'Online',
        cpeCredit: BigInt(20),
        fieldOfStudy: 'Security',
        sponsorID: 'SPONSOR-102',
        stateRegistrationNumber: 'REG-BBB'
      });
    });

    it('should return empty array when owner has no certificates', async () => {
      mockContract.getAllNFTsByOwner.mockResolvedValue([]);

      const certificates = await service.getAllCertificatesByOwner(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS
      );

      expect(certificates).toEqual([]);
    });

    it('should throw error when getAllNFTsByOwner function is not found', async () => {
      mockContract.getAllNFTsByOwner = undefined;

      await expect(
        service.getAllCertificatesByOwner(TEST_CONTRACT_ADDRESS, TEST_OWNER_ADDRESS)
      ).rejects.toThrow(
        'getAllNFTsByOwner function not found on contract. Check the contract address and ABI match the deployed contract.'
      );
    });
  });

  describe('getAllCertificatesWithMetadata', () => {
    const mockCertificatesRaw = [
      [
        'DeFi Academy',
        'Charlie Brown',
        'DeFi Fundamentals',
        BigInt(1704153600),
        'Austin',
        'Hybrid',
        BigInt(25),
        'Finance',
        'SPONSOR-201',
        'REG-CCC'
      ]
    ];

    const mockMetadata = {
      name: 'Certificate NFT',
      description: 'CPE Certificate',
      image: 'https://example.com/image.png',
      attributes: [
        { trait_type: 'Course', value: 'DeFi Fundamentals' },
        { trait_type: 'CPE Hours', value: '25' }
      ]
    };

    beforeEach(() => {
      service = new Web3Service(mockConfigService, TEST_RPC_URL, TEST_PRIVATE_KEY);
      mockContract.getAllNFTsByOwner.mockResolvedValue(mockCertificatesRaw);
      mockContract.tokenOfOwnerByIndex.mockResolvedValue(BigInt(1));
      mockContract.tokenURI.mockResolvedValue('https://example.com/token/1');

      global.fetch = jest.fn().mockResolvedValue({
        json: jest.fn().mockResolvedValue(mockMetadata),
      } as any);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should retrieve certificates with metadata', async () => {
      const certificates = await service.getAllCertificatesWithMetadata(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS,
        true
      );

      expect(certificates).toHaveLength(1);
      expect(certificates[0]).toEqual({
        sponsorName: 'DeFi Academy',
        participantName: 'Charlie Brown',
        courseTitle: 'DeFi Fundamentals',
        dateCompleted: BigInt(1704153600),
        location: 'Austin',
        deliveryMethod: 'Hybrid',
        cpeCredit: BigInt(25),
        fieldOfStudy: 'Finance',
        sponsorID: 'SPONSOR-201',
        stateRegistrationNumber: 'REG-CCC',
        tokenURI: 'https://example.com/token/1',
        metadata: mockMetadata
      });

      expect(mockContract.tokenOfOwnerByIndex).toHaveBeenCalledWith(TEST_OWNER_ADDRESS, BigInt(0));
      expect(mockContract.tokenURI).toHaveBeenCalledWith(BigInt(1));
      expect(global.fetch).toHaveBeenCalledWith('https://example.com/token/1');
    });

    it('should retrieve certificates without metadata when fetchMetadata is false', async () => {
      const certificates = await service.getAllCertificatesWithMetadata(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS,
        false
      );

      expect(certificates).toHaveLength(1);
      expect(certificates[0]).toEqual({
        sponsorName: 'DeFi Academy',
        participantName: 'Charlie Brown',
        courseTitle: 'DeFi Fundamentals',
        dateCompleted: BigInt(1704153600),
        location: 'Austin',
        deliveryMethod: 'Hybrid',
        cpeCredit: BigInt(25),
        fieldOfStudy: 'Finance',
        sponsorID: 'SPONSOR-201',
        stateRegistrationNumber: 'REG-CCC'
      });

      expect(mockContract.tokenOfOwnerByIndex).not.toHaveBeenCalled();
      expect(mockContract.tokenURI).not.toHaveBeenCalled();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should handle fetch errors gracefully', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const certificates = await service.getAllCertificatesWithMetadata(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS,
        true
      );

      expect(certificates[0].tokenURI).toBe('https://example.com/token/1');
      expect(certificates[0].metadata).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to fetch metadata'),
        expect.any(Error)
      );

      consoleWarnSpy.mockRestore();
    });

    it('should handle tokenURI errors gracefully', async () => {
      mockContract.tokenOfOwnerByIndex.mockRejectedValue(new Error('Token not found'));
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const certificates = await service.getAllCertificatesWithMetadata(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS,
        true
      );

      expect(certificates[0]).toEqual({
        sponsorName: 'DeFi Academy',
        participantName: 'Charlie Brown',
        courseTitle: 'DeFi Fundamentals',
        dateCompleted: BigInt(1704153600),
        location: 'Austin',
        deliveryMethod: 'Hybrid',
        cpeCredit: BigInt(25),
        fieldOfStudy: 'Finance',
        sponsorID: 'SPONSOR-201',
        stateRegistrationNumber: 'REG-CCC'
      });
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to get tokenURI'),
        expect.any(Error)
      );

      consoleWarnSpy.mockRestore();
    });

    it('should throw error when tokenOfOwnerByIndex function is not found', async () => {
      mockContract.tokenOfOwnerByIndex = undefined;

      await expect(
        service.getAllCertificatesWithMetadata(TEST_CONTRACT_ADDRESS, TEST_OWNER_ADDRESS, true)
      ).rejects.toThrow(
        'tokenOfOwnerByIndex function not found on contract. Check the contract address and ABI match the deployed contract.'
      );
    });

    it('should throw error when tokenURI function is not found', async () => {
      mockContract.tokenURI = undefined;

      await expect(
        service.getAllCertificatesWithMetadata(TEST_CONTRACT_ADDRESS, TEST_OWNER_ADDRESS, true)
      ).rejects.toThrow(
        'tokenURI function not found on contract. Check the contract address and ABI match the deployed contract.'
      );
    });

    it('should handle multiple certificates with mixed success', async () => {
      const multipleCerts = [
        mockCertificatesRaw[0],
        [
          'Trading Academy',
          'David Lee',
          'NFT Trading',
          BigInt(1704412800),
          'Chicago',
          'Online',
          BigInt(10),
          'Finance',
          'SPONSOR-202',
          'REG-DDD'
        ]
      ];

      mockContract.getAllNFTsByOwner.mockResolvedValue(multipleCerts);
      mockContract.tokenOfOwnerByIndex
        .mockResolvedValueOnce(BigInt(1))
        .mockRejectedValueOnce(new Error('Token error'));

      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const certificates = await service.getAllCertificatesWithMetadata(
        TEST_CONTRACT_ADDRESS,
        TEST_OWNER_ADDRESS,
        true
      );

      expect(certificates).toHaveLength(2);
      expect(certificates[0].metadata).toEqual(mockMetadata);
      expect(certificates[1].metadata).toBeUndefined();

      consoleWarnSpy.mockRestore();
    });
  });
});
