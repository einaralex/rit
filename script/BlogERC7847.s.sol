// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {console} from "forge-std/Console.sol";
import {BlogERC7847} from "../src/BlogERC7847.sol";

contract DeployBlogERC7847 is Script {
    function run() public returns (BlogERC7847) {
        // Set PRIVATE_KEY for Sepolia; for Anvil use default key or pass --private-key
        uint256 defaultAnvilKey = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
        uint256 deployerPrivateKey = vm.envOr("PRIVATE_KEY", defaultAnvilKey);
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);
        BlogERC7847 blog = new BlogERC7847(deployer);
        vm.stopBroadcast();

        console.log("BlogERC7847 deployed at:", address(blog));
        console.log("Use this address for CONTRACT_ADDRESS and VITE_BLOG_CONTRACT");
        return blog;
    }
}
