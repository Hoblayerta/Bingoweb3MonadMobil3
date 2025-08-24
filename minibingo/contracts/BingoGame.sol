// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract BingoGameDemocratic is ReentrancyGuard, Ownable {
    struct GameSession {
        address creator;
        uint256 entryFee; // Puede ser 0 para juego gratis
        address tokenAddress; // address(0) = MON nativo
        uint256 totalPrizePool;
        uint256 maxPlayers;
        uint256 currentPlayers;
        bool isActive;
        bool isFinished;
        mapping(address => bool) players;
        address[] playerList;
        address[] winners;
        address[] sponsors; // Quienes han depositado premios
        mapping(address => uint256) sponsorDeposits;
        uint256 createdAt;
        string gameTitle;
    }

    struct GameConfig {
        uint256 maxPlayersPerSession; // 30
        uint256 minPrizeToStart; // Mínimo prize pool para empezar
    }

    GameConfig public gameConfig;
    uint256 public sessionCounter;
    mapping(uint256 => GameSession) public gameSessions;
    mapping(address => uint256) public playerCurrentSession;

    event SessionCreated(uint256 indexed sessionId, address creator, address tokenAddress, uint256 entryFee, string title);
    event PlayerJoined(uint256 indexed sessionId, address player);
    event PrizeDeposited(uint256 indexed sessionId, address sponsor, uint256 amount);
    event SessionStarted(uint256 indexed sessionId);
    event WinnerRegistered(uint256 indexed sessionId, address winner, uint256 position);
    event PrizesDistributed(uint256 indexed sessionId, uint256 totalDistributed);

    constructor() Ownable(msg.sender) {
        gameConfig = GameConfig({
            maxPlayersPerSession: 50,
            minPrizeToStart: 0 // Permitir juegos sin premios
        });
    }

    // 🎮 CUALQUIERA PUEDE CREAR UNA SESIÓN
    function createSession(
        address _tokenAddress,
        uint256 _entryFee,
        string calldata _gameTitle
    ) external returns (uint256) {
        sessionCounter++;
        GameSession storage newSession = gameSessions[sessionCounter];
        
        newSession.creator = msg.sender;
        newSession.entryFee = _entryFee; // Puede ser 0
        newSession.tokenAddress = _tokenAddress;
        newSession.totalPrizePool = 0;
        newSession.maxPlayers = gameConfig.maxPlayersPerSession;
        newSession.currentPlayers = 0;
        newSession.isActive = true;
        newSession.isFinished = false;
        newSession.createdAt = block.timestamp;
        newSession.gameTitle = _gameTitle;

        emit SessionCreated(sessionCounter, msg.sender, _tokenAddress, _entryFee, _gameTitle);
        return sessionCounter;
    }

    // 💰 CUALQUIERA PUEDE DEPOSITAR PREMIOS (SPONSOR)
    function depositPrizeNative(uint256 _sessionId) external payable nonReentrant {
        GameSession storage session = gameSessions[_sessionId];
        require(session.isActive && !session.isFinished, "Session not active");
        require(session.tokenAddress == address(0), "This session uses ERC20 tokens");
        require(msg.value > 0, "Must deposit some MON");

        session.totalPrizePool += msg.value;
        
        // Registrar sponsor si es la primera vez
        if (session.sponsorDeposits[msg.sender] == 0) {
            session.sponsors.push(msg.sender);
        }
        session.sponsorDeposits[msg.sender] += msg.value;

        emit PrizeDeposited(_sessionId, msg.sender, msg.value);
    }

    function depositPrizeToken(uint256 _sessionId, uint256 _amount) external nonReentrant {
        GameSession storage session = gameSessions[_sessionId];
        require(session.isActive && !session.isFinished, "Session not active");
        require(session.tokenAddress != address(0), "This session uses native MON");
        require(_amount > 0, "Must deposit some tokens");

        IERC20 token = IERC20(session.tokenAddress);
        require(token.transferFrom(msg.sender, address(this), _amount), "Token transfer failed");

        session.totalPrizePool += _amount;
        
        // Registrar sponsor si es la primera vez
        if (session.sponsorDeposits[msg.sender] == 0) {
            session.sponsors.push(msg.sender);
        }
        session.sponsorDeposits[msg.sender] += _amount;

        emit PrizeDeposited(_sessionId, msg.sender, _amount);
    }

    // 🎲 UNIRSE A SESIÓN CON MON NATIVO
    function joinSessionWithNative(uint256 _sessionId) external payable nonReentrant {
        GameSession storage session = gameSessions[_sessionId];
        
        require(session.tokenAddress == address(0), "This session requires ERC20 token");
        require(msg.value == session.entryFee, "Incorrect MON amount");
        
        if (msg.value > 0) {
            session.totalPrizePool += msg.value;
        }
        
        _joinSessionLogic(_sessionId, session);
    }

    // 🎲 UNIRSE A SESIÓN CON TOKENS ERC20
    function joinSession(uint256 _sessionId) external nonReentrant {
        GameSession storage session = gameSessions[_sessionId];
        require(session.tokenAddress != address(0), "Use joinSessionWithNative for MON");
        
        if (session.entryFee > 0) {
            IERC20 token = IERC20(session.tokenAddress);
            require(
                token.transferFrom(msg.sender, address(this), session.entryFee),
                "Token transfer failed"
            );
            session.totalPrizePool += session.entryFee;
        }
        
        _joinSessionLogic(_sessionId, session);
    }

    function _joinSessionLogic(uint256 _sessionId, GameSession storage session) internal {
        require(session.isActive, "Session not active");
        require(!session.isFinished, "Session already finished");
        require(session.currentPlayers < session.maxPlayers, "Session is full");
        require(!session.players[msg.sender], "Already joined this session");
        require(playerCurrentSession[msg.sender] == 0, "Already in another session");

        session.players[msg.sender] = true;
        session.playerList.push(msg.sender);
        session.currentPlayers++;
        playerCurrentSession[msg.sender] = _sessionId;

        emit PlayerJoined(_sessionId, msg.sender);

        // Auto-start si se llena O el creador puede iniciar manualmente
        if (session.currentPlayers == session.maxPlayers) {
            _startSession(_sessionId);
        }
    }

    // 🚀 EL CREADOR O OWNER PUEDEN INICIAR
    function startSession(uint256 _sessionId) external {
        GameSession storage session = gameSessions[_sessionId];
        require(
            msg.sender == session.creator || msg.sender == owner(), 
            "Only creator or owner can start"
        );
        _startSession(_sessionId);
    }

    function _startSession(uint256 _sessionId) internal {
        GameSession storage session = gameSessions[_sessionId];
        require(session.isActive, "Session not active");
        require(session.currentPlayers >= 1, "Need at least 1 player"); // Incluso 1 jugador puede ganar
        
        emit SessionStarted(_sessionId);
    }

    // 🏆 REGISTRAR GANADORES (Creador o Owner)
    function registerWinner(uint256 _sessionId, address _winner) external {
        GameSession storage session = gameSessions[_sessionId];
        require(
            msg.sender == session.creator || msg.sender == owner(),
            "Only creator or owner can register winners"
        );
        require(session.isActive, "Session not active");
        require(!session.isFinished, "Session already finished");
        require(session.players[_winner], "Player not in this session");

        // Check if already a winner
        for (uint i = 0; i < session.winners.length; i++) {
            require(session.winners[i] != _winner, "Already registered as winner");
        }

        session.winners.push(_winner);
        
        emit WinnerRegistered(_sessionId, _winner, session.winners.length);
    }

    // 💸 DISTRIBUCIÓN AUTOMÁTICA
    function finishSessionAndDistribute(uint256 _sessionId) external nonReentrant {
        GameSession storage session = gameSessions[_sessionId];
        require(
            msg.sender == session.creator || msg.sender == owner(),
            "Only creator or owner can finish"
        );
        require(session.isActive, "Session not active");
        require(!session.isFinished, "Session already finished");

        session.isActive = false;
        session.isFinished = true;

        // Si no hay premios, solo terminar la sesión
        if (session.totalPrizePool == 0) {
            _clearPlayersFromSession(_sessionId);
            emit PrizesDistributed(_sessionId, 0);
            return;
        }

        // Si no hay ganadores, devolver premios a sponsors proporcionalmente
        if (session.winners.length == 0) {
            _refundSponsors(_sessionId);
            _clearPlayersFromSession(_sessionId);
            emit PrizesDistributed(_sessionId, 0);
            return;
        }

        // Distribución normal con winners
        _distributePrizes(_sessionId);
        _clearPlayersFromSession(_sessionId);
    }

    function _distributePrizes(uint256 _sessionId) internal {
        GameSession storage session = gameSessions[_sessionId];
        bool isNativeToken = session.tokenAddress == address(0);
        uint256 totalDistributed = 0;

        // Distribución equitativa entre todos los ganadores
        uint256 prizePerWinner = session.totalPrizePool / session.winners.length;
        
        for (uint i = 0; i < session.winners.length; i++) {
            address winner = session.winners[i];
            
            if (isNativeToken) {
                (bool success, ) = payable(winner).call{value: prizePerWinner}("");
                require(success, "Native token transfer failed");
            } else {
                IERC20 token = IERC20(session.tokenAddress);
                require(token.transfer(winner, prizePerWinner), "Token transfer failed");
            }
            
            totalDistributed += prizePerWinner;
        }

        emit PrizesDistributed(_sessionId, totalDistributed);
    }

    function _refundSponsors(uint256 _sessionId) internal {
        GameSession storage session = gameSessions[_sessionId];
        bool isNativeToken = session.tokenAddress == address(0);

        for (uint i = 0; i < session.sponsors.length; i++) {
            address sponsor = session.sponsors[i];
            uint256 refundAmount = session.sponsorDeposits[sponsor];
            
            if (refundAmount > 0) {
                if (isNativeToken) {
                    (bool success, ) = payable(sponsor).call{value: refundAmount}("");
                    require(success, "Refund transfer failed");
                } else {
                    IERC20 token = IERC20(session.tokenAddress);
                    require(token.transfer(sponsor, refundAmount), "Refund transfer failed");
                }
            }
        }
    }

    function _clearPlayersFromSession(uint256 _sessionId) internal {
        GameSession storage session = gameSessions[_sessionId];
        for (uint i = 0; i < session.playerList.length; i++) {
            playerCurrentSession[session.playerList[i]] = 0;
        }
    }

    // 📊 VIEW FUNCTIONS
    function getSessionInfo(uint256 _sessionId) external view returns (
        address creator,
        string memory gameTitle,
        uint256 entryFee,
        address tokenAddress,
        uint256 totalPrizePool,
        uint256 currentPlayers,
        uint256 maxPlayers,
        bool isActive,
        bool isFinished
    ) {
        GameSession storage session = gameSessions[_sessionId];
        return (
            session.creator,
            session.gameTitle,
            session.entryFee,
            session.tokenAddress,
            session.totalPrizePool,
            session.currentPlayers,
            session.maxPlayers,
            session.isActive,
            session.isFinished
        );
    }

    function getSessionPlayers(uint256 _sessionId) external view returns (address[] memory) {
        return gameSessions[_sessionId].playerList;
    }

    function getSessionWinners(uint256 _sessionId) external view returns (address[] memory) {
        return gameSessions[_sessionId].winners;
    }

    function getSessionSponsors(uint256 _sessionId) external view returns (
        address[] memory sponsors, 
        uint256[] memory deposits
    ) {
        GameSession storage session = gameSessions[_sessionId];
        sponsors = session.sponsors;
        deposits = new uint256[](sponsors.length);
        
        for (uint i = 0; i < sponsors.length; i++) {
            deposits[i] = session.sponsorDeposits[sponsors[i]];
        }
    }

    function isPlayerInSession(uint256 _sessionId, address _player) external view returns (bool) {
        return gameSessions[_sessionId].players[_player];
    }

    // 🚨 EMERGENCY FUNCTIONS (Solo Owner del contrato)
    function emergencyWithdrawToken(address _tokenAddress) external onlyOwner {
        require(_tokenAddress != address(0), "Use emergencyWithdrawNative for MON");
        IERC20 token = IERC20(_tokenAddress);
        uint256 balance = token.balanceOf(address(this));
        require(token.transfer(owner(), balance), "Emergency withdraw failed");
    }

    function emergencyWithdrawNative() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Emergency withdraw failed");
    }

    function updateGameConfig(uint256 _maxPlayersPerSession, uint256 _minPrizeToStart) external onlyOwner {
        gameConfig.maxPlayersPerSession = _maxPlayersPerSession;
        gameConfig.minPrizeToStart = _minPrizeToStart;
    }

    receive() external payable {}
}