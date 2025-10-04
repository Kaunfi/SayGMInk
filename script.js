document.addEventListener("DOMContentLoaded", function () {
    const menu = document.getElementById("menu");
    const menuToggle = document.getElementById("menuToggle");

    if (menu && menuToggle) {
        menuToggle.addEventListener("click", function () {
            if (menu.classList.contains("open")) {
                menu.classList.remove("open");
                menu.style.left = "-250px";
            } else {
                menu.classList.add("open");
                menu.style.left = "0";
            }
        });
    } else {
        console.error("Erreur : menu ou bouton menuToggle non trouvé");
    }

    const gmBtn = document.getElementById("gmButton");
    const connectBtn = document.getElementById("connectButton");
    const gmCountSpan = document.getElementById("gmCount");
    const gmCountDiv = document.getElementById("gmCountContainer");
    const messageDiv = document.getElementById("message");

    gmBtn.disabled = true;
    gmBtn.style.opacity = "0.6";
    gmCountDiv.style.display = "none";
    messageDiv.innerText = "Connect your wallet before";
    messageDiv.style.display = "block";
    messageDiv.style.color = "white";

    let walletAddress = null;
    let signer = null;

    async function toggleWallet() {
        if (!window.ethereum) {
            alert("No wallet detected");
            return;
        }
        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            await provider.send("eth_requestAccounts", []);
            signer = await provider.getSigner();
            walletAddress = await signer.getAddress();

            connectBtn.innerText = walletAddress.slice(0, 4) + "..." + walletAddress.slice(-4);
            connectBtn.setAttribute("data-connected", "true");
            gmBtn.disabled = false;
            gmBtn.style.opacity = "";
            messageDiv.style.display = "none";

            updateGMCount();
        } catch (error) {
            console.error("Wallet connection failed:", error);
            alert("Wallet connection failed! Check the console for details.");
        }
    }

    connectBtn.addEventListener("click", function () {
        if (this.getAttribute("data-connected") === "true") {
            disconnectWallet();
        } else {
            toggleWallet();
        }
    });

    function disconnectWallet() {
        connectBtn.innerText = "Connect Wallet";
        connectBtn.setAttribute("data-connected", "false");
        walletAddress = null;
        signer = null;
        gmBtn.disabled = true;
        gmBtn.style.opacity = "0.6";
        gmCountDiv.style.display = "none";
        gmCountSpan.innerText = "0";
        messageDiv.innerText = "Connect your wallet before";
        messageDiv.style.color = "white";
        messageDiv.style.display = "block";
    }

    async function ensureOnINK() {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const network = await provider.getNetwork();

        if (Number(network.chainId) !== 57073) {
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: '0xDEE1' }] // 57073
                });
                return true;
            } catch (err) {
                messageDiv.innerText = "Please switch to Ink!";
                messageDiv.style.display = "block";
                gmBtn.disabled = true;
                return false;
            }
        }
        return true;
    }

    async function sendGM() {
        const isConnected = connectBtn.getAttribute("data-connected");
        if (isConnected !== "true") {
            messageDiv.innerText = "Connect your wallet before";
            messageDiv.style.color = "white";
            messageDiv.style.display = "block";
            return;
        }

        gmBtn.innerText = "Sending...";
        if (!(await ensureOnINK())) {
            gmBtn.innerText = "GM";
            return;
        }

        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();

            const abi = [
                "function sayGM() external",
                "function getGMCount(address user) view returns (uint256)",
            ];

            const contract = new ethers.Contract("0x5FA44e0B159E519F8cd20a22CCED03317602BBEC", abi, signer);
            const tx = await contract.sayGM();
            await tx.wait();

            messageDiv.innerText = "GM sent! ✨";
            messageDiv.style.color = "green";
            messageDiv.style.display = "block";
            updateGMCount();
        } catch (error) {
            console.error("Transaction failed:", error);
            messageDiv.innerText = "Transaction failed!";
            messageDiv.style.color = "red";
            messageDiv.style.display = "block";
        } finally {
            gmBtn.innerText = "GM";
        }
    }

    gmBtn.addEventListener("click", sendGM);

    async function updateGMCount() {
        if (!walletAddress) return;

        try {
            const contract = new ethers.Contract(
                "0x5FA44e0B159E519F8cd20a22CCED03317602BBEC",
                ["function getGMCount(address user) view returns (uint256)"],
                signer
            );

            const gmCount = await contract.getGMCount(walletAddress);
            gmCountSpan.innerText = gmCount.toString();
            gmCountDiv.style.display = "block";
        } catch (error) {
            console.error("Error retrieving GM count:", error);
        }
    }
});