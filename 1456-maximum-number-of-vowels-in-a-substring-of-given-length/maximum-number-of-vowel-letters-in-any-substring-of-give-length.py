class Solution:
    def maxVowels(self, s: str, k: int) -> int:
        """Return the maximum number of vowels in any substring of s with length k."""
        vowels = {"a", "e", "i", "o", "u"}
        count = sum(1 for i in range(k) if s[i] in vowels)
        max_count = count

        for i in range(k, len(s)):
            if s[i] in vowels:
                count += 1
            if s[i - k] in vowels:
                count -= 1
            if count > max_count:
                max_count = count

        return max_count
