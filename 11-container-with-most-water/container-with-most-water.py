class Solution(object):
    def maxArea(self, height):
        l=0
        r=len(height)-1
        max_h=0
        while l<r:
            lh=height[l]
            lr=height[r]
            min_h=min(lh,lr)
            area=min_h * (r-l)
            max_h=max(max_h,area)
            if lh<lr:
                l+=1
            else:
                r-=1
        return max_h