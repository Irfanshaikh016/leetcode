class Solution(object):
    def findMaxAverage(self, nums, k):
        win=sum(nums[:k])
        max_s=win
        for i in range(k,len(nums)):
            win+=nums[i]
            win-=nums[i-k]
            max_s=max(max_s,win)
        return float(max_s)/k