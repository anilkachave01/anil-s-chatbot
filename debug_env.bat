@echo off
echo Testing write > debug_write.txt
echo Node Version: >> debug_write.txt
node -v >> debug_write.txt 2>&1
echo NPM Version: >> debug_write.txt
npm -v >> debug_write.txt 2>&1
echo Path: >> debug_write.txt
echo %PATH% >> debug_write.txt
