# for mysql run 
Get-Content .\cyberAI.sql | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p

#for check table if create
Get-Content -Raw .\cyberAI.sql | Out-Null; & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "USE cybershield_db; SHOW TABLES;"