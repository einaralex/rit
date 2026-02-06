// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title BlogERC7847
 * @dev ERC-7847 Social Media NFT: owner-only personal blog. Each post is an ERC-721 token.
 *      No on-chain id/sig verification; indexers verify off-chain. Only owner can create posts.
 */
contract BlogERC7847 is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    /// @dev ERC-7847: emitted when a post is published. Required by the standard.
    event PubEvent(
        bytes32 id,
        bytes32 indexed pubkey,
        uint256 created_at,
        uint32 indexed kind,
        string content,
        string tags,
        string sig
    );

    constructor(address initialOwner) ERC721("Blog", "POST") Ownable(initialOwner) {}

    /**
     * @dev Creates a post (mints NFT and emits PubEvent). Only callable by owner.
     * @param tokenId Unique token id for this post (caller chooses; e.g. sequential or content-derived).
     * @param uri Metadata URI (ERC-7847 JSON: name, description, image, attributes with id, pubkey, created_at, kind, sig, content, tags, etc.).
     * @param id ERC-7847 event id: sha256(serialized [0, pubkey, created_at, kind, tags, content]).
     * @param pubkey Author public key (32-byte hex, e.g. Nostr/Taproot).
     * @param created_at Unix timestamp (seconds).
     * @param kind Event kind (e.g. 1 = text, 6 = repost).
     * @param content Post text (must match description in metadata).
     * @param tags Serialized tags (e.g. JSON array of tag arrays).
     * @param sig 64-byte hex signature of the event id.
     */
    function createPost(
        uint256 tokenId,
        string calldata uri,
        bytes32 id,
        bytes32 pubkey,
        uint256 created_at,
        uint32 kind,
        string calldata content,
        string calldata tags,
        string calldata sig
    ) external onlyOwner {
        require(tokenId == _nextTokenId, "Blog: sequential tokenId");
        unchecked {
            _nextTokenId = tokenId + 1;
        }
        _safeMint(owner(), tokenId);
        _setTokenURI(tokenId, uri);
        emit PubEvent(id, pubkey, created_at, kind, content, tags, sig);
    }

    /// @return Next token id to use (total number of posts minted).
    function nextTokenId() external view returns (uint256) {
        return _nextTokenId;
    }

    // ----- ERC721 overrides for URI storage -----

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return ERC721URIStorage.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return ERC721.supportsInterface(interfaceId) || ERC721URIStorage.supportsInterface(interfaceId);
    }
}
