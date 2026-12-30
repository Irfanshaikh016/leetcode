class Solution(object):
    def maxVowels(self, s, k):
        win=0
        vowels="aeiou"
        for i in range(k):
            if s[i] in vowels:
                win+=1
        max_s=win
        for i in range(k,len(s)):
            if s[i] in vowels:
                win+=1
            if s[i-k] in vowels:
                win-=1
            max_s=max(max_s,win)
        return max_s 
