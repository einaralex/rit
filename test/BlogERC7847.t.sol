// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {BlogERC7847} from "../src/BlogERC7847.sol";

contract BlogERC7847Test is Test {
    BlogERC7847 public blog;

    address public owner;
    address public stranger;

    function setUp() public {
        owner = address(0x1);
        stranger = address(0x2);
        blog = new BlogERC7847(owner);
    }

    function test_OnlyOwnerCanCreatePost() public {
        vm.prank(owner);
        blog.createPost(
            0,
            "ipfs://QmTest",
            bytes32(uint256(1)),
            bytes32(uint256(2)),
            block.timestamp,
            1,
            "Hello world",
            "[]",
            _sig128()
        );
        assertEq(blog.ownerOf(0), owner);
        assertEq(blog.nextTokenId(), 1);
    }

    function test_NonOwnerCannotCreatePost() public {
        vm.prank(stranger);
        vm.expectRevert();
        blog.createPost(
            0,
            "ipfs://QmTest",
            bytes32(uint256(1)),
            bytes32(uint256(2)),
            block.timestamp,
            1,
            "Hello world",
            "[]",
            _sig128()
        );
    }

    function test_PubEventEmitted() public {
        bytes32 id = bytes32(uint256(0xabc));
        bytes32 pubkey = bytes32(uint256(0xdef));
        uint256 created_at = 1700000000;
        uint32 kind = 1;
        string memory content = "My first post";
        string memory tags = "[[\"e\",\"0x123\"]]";
        string memory sig = _sig128();

        vm.prank(owner);
        vm.expectEmit(true, true, true, true);
        emit BlogERC7847.PubEvent(id, pubkey, created_at, kind, content, tags, sig);
        blog.createPost(0, "ipfs://QmMeta", id, pubkey, created_at, kind, content, tags, sig);
    }

    function test_TokenURIStored() public {
        vm.prank(owner);
        blog.createPost(0, "ipfs://QmFirst", bytes32(0), bytes32(0), block.timestamp, 1, "", "[]", _sig128());
        string memory uri = "ipfs://QmUnique123";
        vm.prank(owner);
        blog.createPost(
            1,
            uri,
            bytes32(0),
            bytes32(0),
            block.timestamp,
            1,
            "",
            "[]",
            _sig128()
        );
        assertEq(blog.tokenURI(1), uri);
    }

    function _sig128() internal pure returns (string memory) {
        return "00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";
    }
}
